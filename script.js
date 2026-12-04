/* ═══════════════════════════════════════════════════════════════════
   STUDY PLANNER — script.js
   Vanilla JS, no frameworks. All state saved to localStorage.
   ═══════════════════════════════════════════════════════════════════ */

'use strict';

// ───────────────────────────────────────────────
// 1. STATE — single source of truth
// ───────────────────────────────────────────────
const STATE = {
  theme:    'light',   // 'light' | 'dark'
  font:     'rounded', // 'rounded' | 'clean' | 'retro'

  tasks:    [],        // [{ id, title, detail, status:'active'|'urgent'|'done', folderId }]
  schedule: [],        // [{ id, start, end, name, note, color, date, location }]
  folders:  [],        // [{ id, name, color }]
  materials: {},       // { [folderId]: [{id, title, notes, link, status, type}] }
  folderInfo: {},      // { [folderId]: {dosen, jadwal, ruang} }

  profile: {
    name:      'Nama Kamu',
    role:      'Peran / Jurusan',
    badge:     '✨ Semangat!',
    birthday:  '1 Jan 2000',
    quote:     'Hidup itu indah',
    avatar:    '🐱',    // emoji or base64 data-url
    cardColor: 'blue',
    stickers:  ['stars'],
    school:    'Universitas',
    semester:  '1',
    y2kSticker: '⭐',
  },

  dateStickers: {},    // { 'YYYY-MM-DD': '⭐' }
  ipodCustomStatus: null, // { icon, label } | null — user-set override, persisted

  // ── Transient UI state (not persisted) ──
  currentFilter:        'all',
  editingTaskId:        null,
  editingScheduleId:    null,
  editingFolderId:      null,
  selectedScheduleColor: 'mint',
  selectedFolderColor:  'blue',
  calendarYear:         new Date().getFullYear(),
  calendarMonth:        new Date().getMonth(),
  selectedDate:         null,       // 'YYYY-MM-DD' or null
  currentFolderId:      null,
  editingMaterialId:    null,
  selectedMaterialStatus: 'paham',
  selectedMaterialType:   'note',   // 'note' | 'file' | 'link'
  currentSubTab:        'notes',    // 'notes' | 'files' | 'links'
  ipodOffset:           0,          // days offset from today for iPod widget
};

// ───────────────────────────────────────────────
// 2. PERSISTENCE
// ───────────────────────────────────────────────
const STORAGE_KEY = 'myDailyPlanner_v1';

/** Save all persistent state to localStorage */
function saveState() {
  const toSave = {
    theme:            STATE.theme,
    font:             STATE.font,
    tasks:            STATE.tasks,
    schedule:         STATE.schedule,
    folders:          STATE.folders,
    profile:          STATE.profile,
    dateStickers:     STATE.dateStickers,
    materials:        STATE.materials,
    folderInfo:       STATE.folderInfo,
    ipodCustomStatus: STATE.ipodCustomStatus,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
}

/** Load state from localStorage, merging with defaults */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.theme)            STATE.theme            = saved.theme;
    if (saved.font)             STATE.font             = saved.font;
    if (saved.tasks)            STATE.tasks            = saved.tasks;
    if (saved.schedule)         STATE.schedule         = saved.schedule;
    if (saved.folders)          STATE.folders          = saved.folders;
    if (saved.profile)          STATE.profile          = { ...STATE.profile, ...saved.profile };
    if (saved.dateStickers)     STATE.dateStickers     = saved.dateStickers;
    if (saved.materials)        STATE.materials        = saved.materials;
    if (saved.folderInfo)       STATE.folderInfo       = saved.folderInfo;
    if (saved.ipodCustomStatus !== undefined)
                                STATE.ipodCustomStatus = saved.ipodCustomStatus;
  } catch(e) {
    console.warn('Could not load saved state:', e);
  }
}

// ───────────────────────────────────────────────
// 3. ID GENERATOR
// ───────────────────────────────────────────────
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ───────────────────────────────────────────────
// 4. DOM ELEMENT CACHE
// ───────────────────────────────────────────────
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

const DOM = {
  html:          document.documentElement,
  greetingText:  $('#greetingText'),
  headerDate:    $('#headerDate'),

  // Nav
  navTabs:       $$('.nav-tab'),
  pages:         $$('.page'),
  btnTheme:      $('#btnTheme'),
  btnFonts:      $$('.btn-font'),
  btnQuickAdd:   $('#btnQuickAdd'),

  // Dashboard
  taskList:      $('#taskList'),
  taskEmpty:     $('#taskEmpty'),
  btnAddTask:    $('#btnAddTask'),
  filterTabs:    $$('.filter-tab'),
  progressFill:  $('#progressFill'),
  progressPct:   $('#progressPct'),
  achievementBadges: $$('.badge'),

  // Profile mini card (dashboard)
  previewCard:   $('#previewCardMini'),
  miniAvatar:    $('#miniAvatar'),
  miniName:      $('#miniName'),
  miniRole:      $('#miniRole'),
  miniBadge:     $('#miniBadge'),
  miniStickers:  $('#miniStickers'),
  btnGoProfile:  $('#btnGoProfile'),

  // Schedule / Calendar
  scheduleTimeline:    $('#scheduleTimeline'),
  scheduleEmpty:       $('#scheduleEmpty'),
  btnAddSchedule:      $('#btnAddSchedule'),
  calGrid:             $('#calGrid'),
  calMonthLabel:       $('#calMonthLabel'),
  calPrevMonth:        $('#calPrevMonth'),
  calNextMonth:        $('#calNextMonth'),
  calTodayBtn:         $('#calTodayBtn'),
  calStickerPanel:     $('#calStickerPanel'),
  calStickerDateLabel: $('#calStickerDateLabel'),
  calStickerOpts:      $('#calStickerOpts'),
  scheduleDate:        $('#scheduleDate'),
  scheduleViewLabel:   $('#scheduleViewLabel'),
  scheduleSelectedDate: $('#scheduleSelectedDate'),

  // iPod widget
  ipodWidget:       $('#ipodWidget'),
  ipodScreen:       $('#ipodScreen'),
  ipodWheel:        $('#ipodWheel'),
  ipodPrevDay:      $('#ipodPrevDay'),
  ipodNextDay:      $('#ipodNextDay'),
  ipodDayLabel:     $('#ipodDayLabel'),
  ipodIcon:         $('#ipodIcon'),
  ipodTrackName:    $('#ipodTrackName'),
  ipodTrackTime:    $('#ipodTrackTime'),
  ipodProgressFill: $('#ipodProgressFill'),
  // iPod status picker popover
  ipodStatusPicker:      $('#ipodStatusPicker'),
  ipodStatusClose:       $('#ipodStatusClose'),
  ipodStatusPresets:     $('#ipodStatusPresets'),
  ipodStatusCustom:      $('#ipodStatusCustom'),
  ipodStatusSaveCustom:  $('#ipodStatusSaveCustom'),

  // Profile / ID Card page (main card)
  idCard:              $('#idCard'),
  cardAvatarDisplay:   $('#cardAvatarDisplay'),
  cardNameDisplay:     $('#cardNameDisplay'),
  cardRoleDisplay:     $('#cardRoleDisplay'),
  cardBadgeDisplay:    $('#cardBadgeDisplay'),
  cardBirthdayDisplay: $('#cardBirthdayDisplay'),
  cardSemesterDisplay: $('#cardSemesterDisplay'),
  cardSchoolDisplay:   $('#cardSchoolDisplay'),
  cardBarcode:         $('#cardBarcode'),
  cardY2kSticker:      $('#cardY2kSticker'),
  cardQuoteStrip:      $('#cardQuoteStrip'),
  cardYear:            $('#cardYear'),
  cardStickers:        $('#cardStickers'),
  // Mini card extra fields (dashboard)
  miniSchoolDisplay:   $('#miniSchoolDisplay'),
  miniBirthdayDisplay: $('#miniBirthdayDisplay'),
  miniSemesterDisplay: $('#miniSemesterDisplay'),
  miniY2kSticker:      $('#miniY2kSticker'),
  miniBarcode:         $('#miniBarcode'),
  miniCardYear:        $('#miniCardYear'),
  avatarPicker:        $('#avatarPicker'),
  avatarUpload:        $('#avatarUpload'),
  inputName:           $('#inputName'),
  inputRole:           $('#inputRole'),
  inputBadge:          $('#inputBadge'),
  inputBirthday:       $('#inputBirthday'),
  inputQuote:          $('#inputQuote'),
  inputSchool:         $('#inputSchool'),
  inputSemester:       $('#inputSemester'),
  cardColorPicker:     $('#cardColorPicker'),
  stickerToggles:      $$('.sticker-btn'),
  y2kStickerPicker:    $('#y2kStickerPicker'),
  btnSaveProfile:      $('#btnSaveProfile'),

  // Folders grid
  foldersGrid:  $('#foldersGrid'),
  foldersEmpty: $('#foldersEmpty'),
  btnAddFolder: $('#btnAddFolder'),

  // Folder detail view
  foldersAllView:      $('#foldersAllView'),
  folderDetailView:    $('#folderDetailView'),
  folderDetailName:    $('#folderDetailName'),
  folderDetailIcon:    $('#folderDetailIcon'),
  folderDetailMeta:    $('#folderDetailMeta'),
  btnBackFolders:      $('#btnBackFolders'),
  btnAddMaterial:      $('#btnAddMaterial'),
  folderDosenDisplay:  $('#folderDosenDisplay'),
  folderJadwalDisplay: $('#folderJadwalDisplay'),
  folderRuangDisplay:  $('#folderRuangDisplay'),
  btnEditFolderInfo:   $('#btnEditFolderInfo'),

  // Folder sub-tabs
  folderSubTabs:    $$('.folder-sub-tab'),
  subPanelNotes:    $('#subpanel-notes'),
  subPanelFiles:    $('#subpanel-files'),
  subPanelLinks:    $('#subpanel-links'),
  materialsList:    $('#materialsList'),
  materialsEmpty:   $('#materialsEmpty'),
  filesList:        $('#filesList'),
  filesEmpty:       $('#filesEmpty'),
  linksList:        $('#linksList'),
  linksEmpty:       $('#linksEmpty'),

  // Task modal
  modalTask:         $('#modalTask'),
  modalTaskTitle:    $('#modalTaskTitle'),
  taskInput:         $('#taskInput'),
  taskDetail:        $('#taskDetail'),
  taskStatus:        $('#taskStatus'),
  taskFolder:        $('#taskFolder'),
  btnSaveTask:       $('#btnSaveTask'),

  // Schedule modal
  modalSchedule:    $('#modalSchedule'),
  modalSchedTitle:  $('#modalScheduleTitle'),
  scheduleStart:    $('#scheduleStart'),
  scheduleEnd:      $('#scheduleEnd'),
  scheduleName:     $('#scheduleName'),
  scheduleLocation: $('#scheduleLocation'),
  scheduleNote:     $('#scheduleNote'),
  colorLabelPicker: $$('.color-label-btn'),
  btnSaveSchedule:  $('#btnSaveSchedule'),

  // Folder modal
  modalFolder:       $('#modalFolder'),
  modalFolderTitle:  $('#modalFolderTitle'),
  folderName:        $('#folderName'),
  folderColorPicker: $$('.folder-color-btn'),
  btnSaveFolder:     $('#btnSaveFolder'),

  // Folder info modal
  modalFolderInfo:  $('#modalFolderInfo'),
  folderInfoDosen:  $('#folderInfoDosen'),
  folderInfoJadwal: $('#folderInfoJadwal'),
  folderInfoRuang:  $('#folderInfoRuang'),
  btnSaveFolderInfo: $('#btnSaveFolderInfo'),

  // Material modal
  modalMaterial:        $('#modalMaterial'),
  modalMaterialTitle:   $('#modalMaterialTitle'),
  materialTypeTabs:     $$('.modal-type-tab'),
  materialTitle:        $('#materialTitle'),
  materialNotes:        $('#materialNotes'),
  materialNotesGroup:   $('#materialNotesGroup'),
  materialLink:         $('#materialLink'),
  materialLinkGroup:    $('#materialLinkGroup'),
  materialStatusPicker: $$('.material-status-btn'),
  btnSaveMaterial:      $('#btnSaveMaterial'),

  // Quick Add modal
  modalQuickAdd: $('#modalQuickAdd'),
  qaTask:        $('#qaTask'),
  qaSchedule:    $('#qaSchedule'),
  qaFolder:      $('#qaFolder'),

  // Confetti
  confettiContainer: $('#confettiContainer'),
};

// ───────────────────────────────────────────────
// 5. HEADER — greeting + date (theme-aware)
// ───────────────────────────────────────────────

/**
 * Build the greeting text.
 * - Dark mode → always shows "focus night" message regardless of hour.
 * - Light mode → shows a cheerful time-based greeting.
 */
function getGreeting() {
  return STATE.theme === 'dark' ? 'Mati Lampu 🌚' : 'Cahaya Ilahi ✨';
}

function updateHeaderDateTime() {
  DOM.greetingText.textContent = getGreeting();

  const now    = new Date();
  const days   = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  DOM.headerDate.textContent = `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
  if (DOM.cardYear) DOM.cardYear.textContent = now.getFullYear();
}

// ───────────────────────────────────────────────
// 6. THEME TOGGLE
// ───────────────────────────────────────────────
function applyTheme(theme) {
  STATE.theme = theme;
  DOM.html.setAttribute('data-theme', theme);
  // Refresh greeting immediately when theme changes
  DOM.greetingText.textContent = getGreeting();
  saveState();
}

function initTheme() {
  DOM.btnTheme.addEventListener('click', () => {
    applyTheme(STATE.theme === 'light' ? 'dark' : 'light');
    DOM.btnTheme.style.transform = 'scale(0.85)';
    setTimeout(() => { DOM.btnTheme.style.transform = ''; }, 160);
  });
}

// ───────────────────────────────────────────────
// 7. FONT SWITCHER
// ───────────────────────────────────────────────
function applyFont(font) {
  STATE.font = font;
  DOM.html.setAttribute('data-font', font);
  DOM.btnFonts.forEach(b => b.classList.toggle('active', b.dataset.font === font));
  saveState();
}

function initFonts() {
  DOM.btnFonts.forEach(btn => {
    btn.addEventListener('click', () => applyFont(btn.dataset.font));
  });
}

// ───────────────────────────────────────────────
// 8. PAGE NAVIGATION
// ───────────────────────────────────────────────
function navigateTo(pageId) {
  DOM.pages.forEach(p => p.classList.remove('active'));
  DOM.navTabs.forEach(t => t.classList.remove('active'));
  const target = $(`#page-${pageId}`);
  if (target) target.classList.add('active');
  const tab = $(`.nav-tab[data-page="${pageId}"]`);
  if (tab)   tab.classList.add('active');
}

function initNav() {
  DOM.navTabs.forEach(tab => {
    tab.addEventListener('click', () => navigateTo(tab.dataset.page));
  });
  DOM.btnGoProfile.addEventListener('click', () => navigateTo('profile'));
}

// ───────────────────────────────────────────────
// 9. MODAL HELPERS
// ───────────────────────────────────────────────
function openModal(id) {
  const modal = $(`#${id}`);
  if (modal) modal.classList.add('open');
}
function closeModal(id) {
  const modal = $(`#${id}`);
  if (modal) modal.classList.remove('open');
}

function initModalClosers() {
  $$('[data-modal]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.modal));
  });
  $$('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      $$('.modal-overlay.open').forEach(m => closeModal(m.id));
    }
  });
}

// ───────────────────────────────────────────────
// 10. QUICK ADD
// ───────────────────────────────────────────────
function initQuickAdd() {
  DOM.btnQuickAdd.addEventListener('click', () => openModal('modalQuickAdd'));

  DOM.qaTask.addEventListener('click', () => {
    closeModal('modalQuickAdd');
    navigateTo('dashboard');
    openAddTaskModal();
  });
  DOM.qaSchedule.addEventListener('click', () => {
    closeModal('modalQuickAdd');
    navigateTo('schedule');
    openAddScheduleModal();
  });
  DOM.qaFolder.addEventListener('click', () => {
    closeModal('modalQuickAdd');
    navigateTo('folders');
    openAddFolderModal();
  });
}

// ───────────────────────────────────────────────
// 11. TASKS
// ───────────────────────────────────────────────

/** Render the full task list based on current filter */
function renderTasks() {
  const filter = STATE.currentFilter;
  let tasks = [...STATE.tasks];

  const order = { urgent: 0, active: 1, done: 2 };
  tasks.sort((a, b) => (order[a.status] ?? 1) - (order[b.status] ?? 1));

  if (filter !== 'all') tasks = tasks.filter(t => t.status === filter);

  DOM.taskList.innerHTML = '';
  DOM.taskEmpty.style.display = tasks.length === 0 ? '' : 'none';

  tasks.forEach(task => {
    const folderName = STATE.folders.find(f => f.id === task.folderId)?.name || '';
    const li = document.createElement('li');
    li.className = 'task-item';
    li.dataset.id     = task.id;
    li.dataset.status = task.status;

    const statusLabel = { active: '🟢 Berjalan', urgent: '🔴 Mendesak', done: '✅ Selesai' };
    const statusClass = { active: 'status-active', urgent: 'status-urgent', done: 'status-done' };

    li.innerHTML = `
      <div class="task-check${task.status === 'done' ? ' checked' : ''}"
           role="checkbox" aria-checked="${task.status === 'done'}" tabindex="0"
           data-id="${task.id}">
        ${task.status === 'done' ? '✓' : ''}
      </div>
      <div class="task-body">
        <div class="task-title">${escHtml(task.title)}</div>
        ${task.detail ? `<div class="task-detail">${escHtml(task.detail)}</div>` : ''}
        <div class="task-meta">
          <span class="task-status-badge ${statusClass[task.status]}">${statusLabel[task.status]}</span>
          ${folderName ? `<span class="task-folder-tag">📁 ${escHtml(folderName)}</span>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="btn-task-action edit" data-id="${task.id}" title="Edit">✏️</button>
        <button class="btn-task-action del"  data-id="${task.id}" title="Hapus">🗑</button>
      </div>
    `;
    DOM.taskList.appendChild(li);
  });

  updateProgress();
  populateFolderSelect();
}

/** Update daily progress bar and achievement badges */
function updateProgress() {
  const total = STATE.tasks.length;
  const done  = STATE.tasks.filter(t => t.status === 'done').length;
  const pct   = total === 0 ? 0 : Math.round((done / total) * 100);

  DOM.progressFill.style.width = `${pct}%`;
  DOM.progressPct.textContent  = `${pct}%`;

  DOM.achievementBadges.forEach(badge => {
    const threshold = parseInt(badge.dataset.threshold);
    if (pct >= threshold) badge.classList.add('unlocked');
    else                  badge.classList.remove('unlocked');
  });
}

function openAddTaskModal() {
  STATE.editingTaskId = null;
  DOM.modalTaskTitle.textContent = '＋ Tugas Baru';
  DOM.taskInput.value  = '';
  DOM.taskDetail.value = '';
  DOM.taskStatus.value = 'active';
  DOM.taskFolder.value = '';
  populateFolderSelect();
  openModal('modalTask');
  setTimeout(() => DOM.taskInput.focus(), 100);
}

function openEditTaskModal(id) {
  const task = STATE.tasks.find(t => t.id === id);
  if (!task) return;
  STATE.editingTaskId = id;
  DOM.modalTaskTitle.textContent = '✏️ Edit Tugas';
  DOM.taskInput.value  = task.title;
  DOM.taskDetail.value = task.detail || '';
  DOM.taskStatus.value = task.status;
  populateFolderSelect();
  DOM.taskFolder.value = task.folderId || '';
  openModal('modalTask');
  setTimeout(() => DOM.taskInput.focus(), 100);
}

function populateFolderSelect() {
  DOM.taskFolder.innerHTML = '<option value="">— Tanpa Folder —</option>';
  STATE.folders.forEach(f => {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = f.name;
    DOM.taskFolder.appendChild(opt);
  });
}

function saveTask() {
  const title = DOM.taskInput.value.trim();
  if (!title) { shakeInput(DOM.taskInput); return; }
  const data = {
    title,
    detail:   DOM.taskDetail.value.trim(),
    status:   DOM.taskStatus.value,
    folderId: DOM.taskFolder.value || null,
  };
  if (STATE.editingTaskId) {
    const idx = STATE.tasks.findIndex(t => t.id === STATE.editingTaskId);
    if (idx !== -1) STATE.tasks[idx] = { ...STATE.tasks[idx], ...data };
  } else {
    STATE.tasks.unshift({ id: genId(), ...data });
  }
  saveState();
  renderTasks();
  closeModal('modalTask');
}

function toggleTask(id) {
  const task = STATE.tasks.find(t => t.id === id);
  if (!task) return;
  const wasActive = task.status !== 'done';
  task.status = wasActive ? 'done' : 'active';
  saveState();
  renderTasks();
  if (wasActive) spawnConfetti();
}

function deleteTask(id) {
  STATE.tasks = STATE.tasks.filter(t => t.id !== id);
  saveState();
  renderTasks();
}

function initTasks() {
  DOM.btnAddTask.addEventListener('click', openAddTaskModal);
  DOM.btnSaveTask.addEventListener('click', saveTask);

  DOM.filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      STATE.currentFilter = tab.dataset.filter;
      DOM.filterTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderTasks();
    });
  });

  DOM.taskList.addEventListener('click', (e) => {
    const checkEl = e.target.closest('.task-check');
    const editBtn  = e.target.closest('.btn-task-action.edit');
    const delBtn   = e.target.closest('.btn-task-action.del');
    if (checkEl) toggleTask(checkEl.dataset.id);
    if (editBtn)  openEditTaskModal(editBtn.dataset.id);
    if (delBtn)   deleteTask(delBtn.dataset.id);
  });

  DOM.taskList.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      const checkEl = e.target.closest('.task-check');
      if (checkEl) { e.preventDefault(); toggleTask(checkEl.dataset.id); }
    }
  });

  DOM.taskInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveTask();
  });
}

// ───────────────────────────────────────────────
// 12. SCHEDULE
// ───────────────────────────────────────────────

/** Render schedule timeline — filtered by selectedDate if one is active */
function renderSchedule() {
  let items = [...STATE.schedule].sort((a, b) => a.start.localeCompare(b.start));

  if (STATE.selectedDate) {
    items = items.filter(item => item.date === STATE.selectedDate);
  }

  DOM.scheduleTimeline.innerHTML = '';
  DOM.scheduleEmpty.style.display = items.length === 0 ? '' : 'none';

  // Update header label
  if (STATE.selectedDate) {
    const d = parseDateStr(STATE.selectedDate);
    DOM.scheduleViewLabel.textContent = `Jadwal — ${formatDateLabel(d)}`;
    DOM.scheduleSelectedDate.textContent = formatDateLabel(d);
    DOM.scheduleSelectedDate.style.display = '';
  } else {
    DOM.scheduleViewLabel.textContent = 'Jadwal Harian';
    DOM.scheduleSelectedDate.style.display = 'none';
  }

  items.forEach(item => {
    const block = document.createElement('div');
    block.className = 'schedule-block';
    block.dataset.id = item.id;

    const locationHtml = item.location
      ? `<div class="schedule-location">📍 ${escHtml(item.location)}</div>`
      : '';

    block.innerHTML = `
      <div class="schedule-time-col">
        ${formatTime(item.start)}<br>
        <span style="font-weight:400">— ${formatTime(item.end)}</span>
      </div>
      <div class="schedule-card" data-color="${item.color}">
        <div class="schedule-info">
          <div class="schedule-name">${escHtml(item.name)}</div>
          ${locationHtml}
          ${item.note ? `<div class="schedule-note">${escHtml(item.note)}</div>` : ''}
        </div>
        <div class="schedule-actions">
          <button class="btn-task-action edit" data-id="${item.id}" title="Edit">✏️</button>
          <button class="btn-task-action del"  data-id="${item.id}" title="Hapus">🗑</button>
        </div>
      </div>
    `;
    DOM.scheduleTimeline.appendChild(block);
  });

  // Refresh iPod widget whenever schedule changes
  updateIpodWidget();
}

/** Format "HH:MM" → "08.00" */
function formatTime(t) {
  if (!t) return '--';
  return t.replace(':', '.');
}

function openAddScheduleModal() {
  STATE.editingScheduleId = null;
  DOM.modalSchedTitle.textContent = '＋ Jadwal Baru';
  DOM.scheduleStart.value    = '';
  DOM.scheduleEnd.value      = '';
  DOM.scheduleName.value     = '';
  DOM.scheduleLocation.value = '';
  DOM.scheduleNote.value     = '';
  DOM.scheduleDate.value     = STATE.selectedDate || '';
  setColorLabelActive('mint');
  openModal('modalSchedule');
  setTimeout(() => DOM.scheduleName.focus(), 100);
}

function openEditScheduleModal(id) {
  const item = STATE.schedule.find(s => s.id === id);
  if (!item) return;
  STATE.editingScheduleId = id;
  DOM.modalSchedTitle.textContent = '✏️ Edit Jadwal';
  DOM.scheduleDate.value     = item.date     || '';
  DOM.scheduleStart.value    = item.start;
  DOM.scheduleEnd.value      = item.end;
  DOM.scheduleName.value     = item.name;
  DOM.scheduleLocation.value = item.location || '';
  DOM.scheduleNote.value     = item.note     || '';
  setColorLabelActive(item.color);
  openModal('modalSchedule');
}

function setColorLabelActive(color) {
  STATE.selectedScheduleColor = color;
  DOM.colorLabelPicker.forEach(btn => btn.classList.toggle('active', btn.dataset.color === color));
}

function saveSchedule() {
  const name = DOM.scheduleName.value.trim();
  if (!name) { shakeInput(DOM.scheduleName); return; }
  const data = {
    date:     DOM.scheduleDate.value  || null,
    start:    DOM.scheduleStart.value,
    end:      DOM.scheduleEnd.value,
    name,
    location: DOM.scheduleLocation.value.trim(),
    note:     DOM.scheduleNote.value.trim(),
    color:    STATE.selectedScheduleColor,
  };
  if (STATE.editingScheduleId) {
    const idx = STATE.schedule.findIndex(s => s.id === STATE.editingScheduleId);
    if (idx !== -1) STATE.schedule[idx] = { ...STATE.schedule[idx], ...data };
  } else {
    STATE.schedule.push({ id: genId(), ...data });
  }
  saveState();
  renderSchedule();
  renderCalendar();
  closeModal('modalSchedule');
}

function deleteSchedule(id) {
  STATE.schedule = STATE.schedule.filter(s => s.id !== id);
  saveState();
  renderSchedule();
  renderCalendar();
}

function initSchedule() {
  DOM.btnAddSchedule.addEventListener('click', openAddScheduleModal);
  DOM.btnSaveSchedule.addEventListener('click', saveSchedule);

  DOM.colorLabelPicker.forEach(btn => {
    btn.addEventListener('click', () => setColorLabelActive(btn.dataset.color));
  });

  DOM.scheduleTimeline.addEventListener('click', (e) => {
    const editBtn = e.target.closest('.btn-task-action.edit');
    const delBtn  = e.target.closest('.btn-task-action.del');
    if (editBtn) openEditScheduleModal(editBtn.dataset.id);
    if (delBtn)  deleteSchedule(delBtn.dataset.id);
  });

  DOM.scheduleName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveSchedule();
  });
}

// ───────────────────────────────────────────────
// 13. iPOD WIDGET
// ───────────────────────────────────────────────

/**
 * Get a 'YYYY-MM-DD' string for today + offset days.
 */
function getOffsetDateStr(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toDateStr(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Update the iPod widget.
 * Priority:
 *   1. If a schedule item is currently active (today, now) → show it (overrides custom).
 *   2. Else if user has set a custom status → show that.
 *   3. Else auto-detect (next item or free time).
 */
function updateIpodWidget() {
  const dateStr  = getOffsetDateStr(STATE.ipodOffset);
  const items    = STATE.schedule
    .filter(s => s.date === dateStr)
    .sort((a, b) => a.start.localeCompare(b.start));

  // Day label
  if      (STATE.ipodOffset ===  0) DOM.ipodDayLabel.textContent = 'Hari Ini';
  else if (STATE.ipodOffset ===  1) DOM.ipodDayLabel.textContent = 'Besok';
  else if (STATE.ipodOffset === -1) DOM.ipodDayLabel.textContent = 'Kemarin';
  else {
    const d    = parseDateStr(dateStr);
    const days = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
    DOM.ipodDayLabel.textContent = `${days[d.getDay()]} ${d.getDate()}`;
  }

  const colorIcons = { mint:'🌿', pink:'🌸', lavender:'💜', butter:'🧈', peach:'🍑', sky:'🩵' };
  const now      = new Date();
  const nowMins  = now.getHours() * 60 + now.getMinutes();

  // 1. Find currently-active scheduled item (only on today's view)
  let active = null;
  let next   = null;

  if (STATE.ipodOffset === 0) {
    for (const item of items) {
      const [sh, sm] = item.start.split(':').map(Number);
      const [eh, em] = item.end.split(':').map(Number);
      const startMin = sh * 60 + sm;
      const endMin   = eh * 60 + em;
      if (nowMins >= startMin && nowMins < endMin) {
        active = item;
        const progress = Math.round(((nowMins - startMin) / (endMin - startMin)) * 100);
        DOM.ipodProgressFill.style.width = `${progress}%`;
        break;
      }
      if (nowMins < startMin && !next) next = item;
    }
  }

  // Active schedule item takes top priority — always shown
  if (active) {
    DOM.ipodIcon.textContent      = colorIcons[active.color] || '🎵';
    DOM.ipodTrackName.textContent = active.name;
    DOM.ipodTrackTime.textContent = `${formatTime(active.start)} – ${formatTime(active.end)}`;
    return;
  }

  // 2. User-set custom status (shown when no active scheduled item)
  if (STATE.ipodCustomStatus) {
    DOM.ipodIcon.textContent      = STATE.ipodCustomStatus.icon;
    DOM.ipodTrackName.textContent = STATE.ipodCustomStatus.label;
    DOM.ipodTrackTime.textContent = 'Status Manual ✏️';
    DOM.ipodProgressFill.style.width = '0%';
    return;
  }

  // 3. Auto: next item, or first item on other days, or free time
  if (items.length === 0) {
    DOM.ipodIcon.textContent      = '✨';
    DOM.ipodTrackName.textContent = 'Free Time';
    DOM.ipodTrackTime.textContent = 'Santai ☀️';
    DOM.ipodProgressFill.style.width = '0%';
    return;
  }

  if (next) {
    DOM.ipodIcon.textContent      = colorIcons[next.color] || '⏭';
    DOM.ipodTrackName.textContent = `Berikutnya: ${next.name}`;
    DOM.ipodTrackTime.textContent = formatTime(next.start);
    DOM.ipodProgressFill.style.width = '0%';
  } else {
    const first = items[0];
    DOM.ipodIcon.textContent      = colorIcons[first.color] || '🎵';
    DOM.ipodTrackName.textContent = first.name;
    DOM.ipodTrackTime.textContent = `${formatTime(first.start)} – ${formatTime(first.end)}`;
    DOM.ipodProgressFill.style.width = STATE.ipodOffset < 0 ? '100%' : '0%';
  }
}

/** Open the iPod status picker */
function openIpodPicker() {
  // Highlight currently active preset
  const current = STATE.ipodCustomStatus;
  $$('.ipod-status-btn').forEach(btn => {
    btn.classList.toggle('active-status',
      current && btn.dataset.icon === current.icon && btn.dataset.label === current.label
    );
  });
  DOM.ipodStatusCustom.value       = '';
  DOM.ipodStatusPicker.style.display = '';
  setTimeout(() => DOM.ipodStatusCustom.focus(), 60);
}

/** Close the iPod status picker */
function closeIpodPicker() {
  DOM.ipodStatusPicker.style.display = 'none';
}

/** Set a custom status and persist */
function setIpodStatus(icon, label) {
  STATE.ipodCustomStatus = { icon, label };
  saveState();
  updateIpodWidget();
  closeIpodPicker();
}

function initIpod() {
  // Day navigation
  DOM.ipodPrevDay.addEventListener('click', (e) => {
    e.stopPropagation();
    STATE.ipodOffset--;
    updateIpodWidget();
  });
  DOM.ipodNextDay.addEventListener('click', (e) => {
    e.stopPropagation();
    STATE.ipodOffset++;
    updateIpodWidget();
  });

  // Open picker on screen click (but not on nav day buttons)
  DOM.ipodScreen.addEventListener('click', (e) => {
    if (e.target.closest('.ipod-day-btn')) return; // ignore nav buttons
    openIpodPicker();
  });
  DOM.ipodScreen.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('.ipod-day-btn')) {
      e.preventDefault();
      openIpodPicker();
    }
  });

  // Click wheel also opens picker
  DOM.ipodWheel.addEventListener('click', openIpodPicker);
  DOM.ipodWheel.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIpodPicker(); }
  });

  // Close picker
  DOM.ipodStatusClose.addEventListener('click', closeIpodPicker);

  // Preset status buttons
  DOM.ipodStatusPresets.addEventListener('click', (e) => {
    const btn = e.target.closest('.ipod-status-btn');
    if (!btn) return;
    setIpodStatus(btn.dataset.icon, btn.dataset.label);
  });

  // Custom text status
  DOM.ipodStatusSaveCustom.addEventListener('click', () => {
    const raw = DOM.ipodStatusCustom.value.trim();
    if (!raw) { shakeInput(DOM.ipodStatusCustom); return; }
    // Split off leading emoji if present
    const match = raw.match(/^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)\s*(.*)/u);
    const icon  = match ? match[1] : '✏️';
    const label = match ? (match[2] || raw) : raw;
    setIpodStatus(icon, label);
  });
  DOM.ipodStatusCustom.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') DOM.ipodStatusSaveCustom.click();
    if (e.key === 'Escape') closeIpodPicker();
  });

  // Close picker when clicking outside it
  document.addEventListener('click', (e) => {
    if (DOM.ipodStatusPicker.style.display === 'none') return; // already closed
    if (!e.target.closest('#ipodStatusPicker') &&
        !e.target.closest('#ipodScreen') &&
        !e.target.closest('#ipodWheel')) {
      closeIpodPicker();
    }
  });

  updateIpodWidget();
}

// ───────────────────────────────────────────────
// 14. CALENDAR
// ───────────────────────────────────────────────

function toDateStr(year, month, day) {
  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function parseDateStr(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

function formatDateLabel(date) {
  const days   = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
  const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function todayStr() {
  const n = new Date();
  return toDateStr(n.getFullYear(), n.getMonth(), n.getDate());
}

function renderCalendar() {
  const year  = STATE.calendarYear;
  const month = STATE.calendarMonth;
  const today = todayStr();

  const monthNames = ['Januari','Februari','Maret','April','Mei','Juni',
                      'Juli','Agustus','September','Oktober','November','Desember'];
  DOM.calMonthLabel.textContent = `${monthNames[month]} ${year}`;

  const firstDay    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  DOM.calGrid.innerHTML = '';
  const frag = document.createDocumentFragment();

  // Empty leading cells
  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement('div');
    empty.className = 'cal-day cal-empty';
    empty.setAttribute('aria-hidden', 'true');
    frag.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = toDateStr(year, month, day);
    const cell    = document.createElement('div');
    cell.className = 'cal-day';
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-label', dateStr);
    cell.dataset.date = dateStr;

    if (dateStr === today)              cell.classList.add('cal-today');
    if (dateStr === STATE.selectedDate) cell.classList.add('cal-selected');

    const numEl = document.createElement('span');
    numEl.className = 'cal-day-num';
    numEl.textContent = day;
    cell.appendChild(numEl);

    // Color dots from schedule items
    const dotsEl     = document.createElement('div');
    dotsEl.className = 'cal-day-dots';
    const schedItems = STATE.schedule.filter(s => s.date === dateStr);
    const seenColors = new Set();
    schedItems.forEach(s => {
      if (seenColors.size >= 4) return;
      if (!seenColors.has(s.color)) {
        seenColors.add(s.color);
        const dot = document.createElement('span');
        dot.className = 'cal-dot';
        dot.dataset.color = s.color;
        dotsEl.appendChild(dot);
      }
    });

    // Urgent task reminder dot on today
    if (STATE.tasks.some(t => t.status === 'urgent') && dateStr === today && !seenColors.has('urgent')) {
      const dot = document.createElement('span');
      dot.className = 'cal-dot';
      dot.dataset.color = 'urgent';
      dotsEl.appendChild(dot);
    }

    if (dotsEl.children.length > 0) cell.appendChild(dotsEl);

    // Date sticker
    const sticker = STATE.dateStickers[dateStr];
    if (sticker) {
      const stickerEl = document.createElement('span');
      stickerEl.className = 'cal-day-sticker';
      stickerEl.textContent = sticker;
      stickerEl.setAttribute('aria-hidden', 'true');
      cell.appendChild(stickerEl);
    }

    frag.appendChild(cell);
  }

  DOM.calGrid.appendChild(frag);
}

function selectCalendarDate(dateStr) {
  STATE.selectedDate = dateStr;
  renderCalendar();
  renderSchedule();
  showStickerPanel(dateStr);
}

function showStickerPanel(dateStr) {
  const d = parseDateStr(dateStr);
  DOM.calStickerDateLabel.textContent = formatDateLabel(d);
  DOM.calStickerPanel.style.display = '';

  const current = STATE.dateStickers[dateStr] || '';
  $$('.cal-sticker-btn').forEach(btn => {
    btn.classList.toggle('active-sticker', btn.dataset.sticker === current && current !== '');
  });
}

function setStickerForDate(dateStr, sticker) {
  if (!dateStr) return;
  if (sticker === '') delete STATE.dateStickers[dateStr];
  else                STATE.dateStickers[dateStr] = sticker;
  saveState();
  renderCalendar();
  showStickerPanel(dateStr);
}

function calPrev() {
  STATE.calendarMonth--;
  if (STATE.calendarMonth < 0) { STATE.calendarMonth = 11; STATE.calendarYear--; }
  renderCalendar();
}

function calNext() {
  STATE.calendarMonth++;
  if (STATE.calendarMonth > 11) { STATE.calendarMonth = 0; STATE.calendarYear++; }
  renderCalendar();
}

function calGoToday() {
  const now = new Date();
  STATE.calendarYear  = now.getFullYear();
  STATE.calendarMonth = now.getMonth();
  selectCalendarDate(todayStr());
}

function initCalendar() {
  DOM.calPrevMonth.addEventListener('click', (e) => { e.stopPropagation(); calPrev(); });
  DOM.calNextMonth.addEventListener('click', (e) => { e.stopPropagation(); calNext(); });
  DOM.calTodayBtn.addEventListener('click',  (e) => { e.stopPropagation(); calGoToday(); });

  DOM.calGrid.addEventListener('click', (e) => {
    e.stopPropagation();
    const cell = e.target.closest('.cal-day:not(.cal-empty)');
    if (!cell || !cell.dataset.date) return;
    selectCalendarDate(cell.dataset.date);
  });

  DOM.calStickerOpts.addEventListener('click', (e) => {
    e.stopPropagation();
    const btn = e.target.closest('.cal-sticker-btn');
    if (!btn || !STATE.selectedDate) return;
    setStickerForDate(STATE.selectedDate, btn.dataset.sticker);
  });

  renderCalendar();
}

// ───────────────────────────────────────────────
// 15. PROFILE / ID CARD
// ───────────────────────────────────────────────

/**
 * Generate CSS barcode bars inside an element.
 * Creates 24 bars with varying widths/heights for a realistic barcode look.
 */
function generateBarcode(el) {
  if (!el) return;
  el.innerHTML = '';
  const frag = document.createDocumentFragment();
  const count = 28;
  for (let i = 0; i < count; i++) {
    const bar = document.createElement('div');
    bar.className = 'card-barcode-bar';
    // Vary height and width for barcode look
    const heights = [100, 80, 100, 60, 100, 80, 100];
    bar.style.height = `${heights[i % heights.length]}%`;
    bar.style.width  = i % 3 === 0 ? '3px' : '1.5px';
    frag.appendChild(bar);
  }
  el.appendChild(frag);
}

/** Render/update the live ID card and mini card preview */
function renderIDCard() {
  const p = STATE.profile;

  // Avatar
  const avatarHtml = isDataUrl(p.avatar)
    ? `<img src="${p.avatar}" alt="avatar" />`
    : p.avatar;
  DOM.cardAvatarDisplay.innerHTML = avatarHtml;

  // Fields
  DOM.cardNameDisplay.textContent     = p.name       || 'Nama Kamu';
  DOM.cardRoleDisplay.textContent     = p.role       || 'Jurusan / Prodi';
  DOM.cardBadgeDisplay.textContent    = p.badge      || '✨ Semangat!';
  DOM.cardBirthdayDisplay.textContent = p.birthday   || '1 Jan 2000';
  DOM.cardSemesterDisplay.textContent = p.semester   || '1';
  DOM.cardSchoolDisplay.textContent   = p.school     || 'Universitas';
  DOM.cardQuoteStrip.textContent      = `"${p.quote || 'Hidup itu indah'}"`;
  DOM.cardY2kSticker.textContent      = p.y2kSticker || '⭐';
  DOM.idCard.dataset.cardColor        = p.cardColor  || 'blue';

  // Stickers on main card
  renderStickers(DOM.cardStickers, p.stickers);

  // Barcode
  generateBarcode(DOM.cardBarcode);

  // ── Mini card on dashboard (full Student Pass mirror) ──
  const miniAvatarHtml = isDataUrl(p.avatar)
    ? `<img src="${p.avatar}" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`
    : p.avatar;
  DOM.miniAvatar.innerHTML       = miniAvatarHtml;
  DOM.miniName.textContent       = p.name       || 'Nama Kamu';
  DOM.miniRole.textContent       = p.role       || 'Jurusan / Prodi';
  DOM.miniBadge.textContent      = p.badge      || '✨ Semangat!';
  DOM.miniSchoolDisplay.textContent   = p.school   || 'Universitas';
  DOM.miniBirthdayDisplay.textContent = p.birthday || '1 Jan 2000';
  DOM.miniSemesterDisplay.textContent = p.semester || '1';
  DOM.miniY2kSticker.textContent      = p.y2kSticker || '⭐';
  DOM.previewCard.dataset.cardColor   = p.cardColor  || 'blue';
  renderStickers(DOM.miniStickers, p.stickers);
  generateBarcode(DOM.miniBarcode);
  if (DOM.miniCardYear) DOM.miniCardYear.textContent = new Date().getFullYear();
}

/** Render decorative sticker overlays on a card */
function renderStickers(container, activeStickers) {
  container.innerHTML = '';
  if (!activeStickers || activeStickers.length === 0) return;

  const stickerSets = {
    stars:    ['⭐','🌟','✦','⭐','✦'],
    hearts:   ['💖','💗','💕','💖','💗'],
    sparkles: ['✨','💫','✨','💫','✨'],
    spooky:    ['👻','💀','👻','💀','👻'],
    halloween: ['🎃','🕷️','🎃','🕷️','🦇'],
    bats:      ['🦇','🌙','🦇','🧪','🦇'],
  };

  const horrorKeys = new Set(['spooky','halloween','bats']);

  const positions = [
    { top: '8%',  left: '5%'  },
    { top: '15%', right: '6%' },
    { top: '50%', right: '4%' },
    { top: '70%', left: '4%'  },
    { top: '85%', right: '8%' },
  ];

  let count = 0;
  activeStickers.forEach(key => {
    const set = stickerSets[key];
    if (!set) return;
    const isHorror = horrorKeys.has(key);
    set.forEach(s => {
      if (count >= positions.length) return;
      const span = document.createElement('span');
      span.className = 'sticker-item';
      span.textContent = s;
      if (isHorror) span.dataset.horror = 'true';
      const pos = positions[count % positions.length];
      Object.assign(span.style, {
        ...pos,
        animationDelay: `${(count * 0.4).toFixed(1)}s`,
        fontSize: `${0.8 + Math.random() * 0.4}rem`,
      });
      container.appendChild(span);
      count++;
    });
  });
}

function isDataUrl(str) {
  return typeof str === 'string' && str.startsWith('data:');
}

/** Populate the editor form from STATE.profile */
function populateProfileForm() {
  const p = STATE.profile;
  DOM.inputName.value     = p.name     || '';
  DOM.inputRole.value     = p.role     || '';
  DOM.inputBadge.value    = p.badge    || '';
  DOM.inputBirthday.value = p.birthday || '';
  DOM.inputQuote.value    = p.quote    || '';
  DOM.inputSchool.value   = p.school   || '';
  DOM.inputSemester.value = p.semester || '';

  $$('.avatar-opt').forEach(btn => btn.classList.toggle('active', btn.dataset.avatar === p.avatar));
  $$('.color-opt').forEach(btn  => btn.classList.toggle('active', btn.dataset.color  === p.cardColor));
  $$('.y2k-sticker-opt').forEach(btn => btn.classList.toggle('active', btn.dataset.sticker === p.y2kSticker));
  DOM.stickerToggles.forEach(btn => btn.classList.toggle('active', p.stickers.includes(btn.dataset.sticker)));
}

function initProfile() {
  // Live preview: text fields
  DOM.inputName.addEventListener('input', () => {
    DOM.cardNameDisplay.textContent = DOM.inputName.value || 'Nama Kamu';
    DOM.miniName.textContent        = DOM.inputName.value || 'Nama Kamu';
  });
  DOM.inputRole.addEventListener('input', () => {
    DOM.cardRoleDisplay.textContent = DOM.inputRole.value || 'Jurusan / Prodi';
    DOM.miniRole.textContent        = DOM.inputRole.value || 'Peran / Jurusan';
  });
  DOM.inputBadge.addEventListener('input', () => {
    DOM.cardBadgeDisplay.textContent = DOM.inputBadge.value || '✨ Semangat!';
    DOM.miniBadge.textContent        = DOM.inputBadge.value || '✨ Semangat!';
  });
  DOM.inputBirthday.addEventListener('input', () => {
    const v = DOM.inputBirthday.value || '1 Jan 2000';
    DOM.cardBirthdayDisplay.textContent = v;
    DOM.miniBirthdayDisplay.textContent = v;
  });
  DOM.inputSchool.addEventListener('input', () => {
    const v = DOM.inputSchool.value || 'Universitas';
    DOM.cardSchoolDisplay.textContent  = v;
    DOM.miniSchoolDisplay.textContent  = v;
  });
  DOM.inputSemester.addEventListener('input', () => {
    const v = DOM.inputSemester.value || '1';
    DOM.cardSemesterDisplay.textContent = v;
    DOM.miniSemesterDisplay.textContent = v;
  });
  DOM.inputQuote.addEventListener('input', () => {
    DOM.cardQuoteStrip.textContent = `"${DOM.inputQuote.value || 'Hidup itu indah'}"`;
  });

  // Avatar picker (emoji buttons)
  DOM.avatarPicker.addEventListener('click', (e) => {
    const btn = e.target.closest('.avatar-opt');
    if (!btn) return;
    $$('.avatar-opt').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const em = btn.dataset.avatar;
    DOM.cardAvatarDisplay.innerHTML = em;
    DOM.miniAvatar.innerHTML = em;
    STATE.profile._previewAvatar = em;
  });

  // Avatar upload (FileReader)
  DOM.avatarUpload.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      DOM.cardAvatarDisplay.innerHTML = `<img src="${dataUrl}" alt="avatar" />`;
      DOM.miniAvatar.innerHTML = `<img src="${dataUrl}" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`;
      $$('.avatar-opt').forEach(b => b.classList.remove('active'));
      STATE.profile._previewAvatar = dataUrl;
    };
    reader.readAsDataURL(file);
  });

  // Card color picker
  DOM.cardColorPicker.addEventListener('click', (e) => {
    const btn = e.target.closest('.color-opt');
    if (!btn) return;
    $$('.color-opt').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const color = btn.dataset.color;
    DOM.idCard.dataset.cardColor     = color;
    DOM.previewCard.dataset.cardColor = color;
    STATE.profile._previewCardColor  = color;
  });

  // Y2K sticker picker for card corner
  DOM.y2kStickerPicker.addEventListener('click', (e) => {
    const btn = e.target.closest('.y2k-sticker-opt');
    if (!btn) return;
    $$('.y2k-sticker-opt').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    DOM.cardY2kSticker.textContent  = btn.dataset.sticker;
    DOM.miniY2kSticker.textContent  = btn.dataset.sticker;
    STATE.profile._previewY2kSticker = btn.dataset.sticker;
  });

  // Sticker surface toggles
  DOM.stickerToggles.forEach(btn => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('active');
      const activeStickers = DOM.stickerToggles
        .filter(b => b.classList.contains('active'))
        .map(b => b.dataset.sticker);
      renderStickers(DOM.cardStickers, activeStickers);
      renderStickers(DOM.miniStickers, activeStickers);
      STATE.profile._previewStickers = activeStickers;
    });
  });

  // Save profile
  DOM.btnSaveProfile.addEventListener('click', () => {
    STATE.profile.name     = DOM.inputName.value.trim()     || STATE.profile.name;
    STATE.profile.role     = DOM.inputRole.value.trim()     || STATE.profile.role;
    STATE.profile.badge    = DOM.inputBadge.value.trim()    || STATE.profile.badge;
    STATE.profile.birthday = DOM.inputBirthday.value.trim() || STATE.profile.birthday;
    STATE.profile.quote    = DOM.inputQuote.value.trim()    || STATE.profile.quote;
    STATE.profile.school   = DOM.inputSchool.value.trim()   || STATE.profile.school;
    STATE.profile.semester = DOM.inputSemester.value.trim() || STATE.profile.semester;

    if (STATE.profile._previewAvatar    !== undefined) STATE.profile.avatar    = STATE.profile._previewAvatar;
    if (STATE.profile._previewCardColor !== undefined) STATE.profile.cardColor = STATE.profile._previewCardColor;
    if (STATE.profile._previewStickers  !== undefined) STATE.profile.stickers  = STATE.profile._previewStickers;
    if (STATE.profile._previewY2kSticker !== undefined) STATE.profile.y2kSticker = STATE.profile._previewY2kSticker;

    delete STATE.profile._previewAvatar;
    delete STATE.profile._previewCardColor;
    delete STATE.profile._previewStickers;
    delete STATE.profile._previewY2kSticker;

    saveState();
    renderIDCard();

    const btn = DOM.btnSaveProfile;
    btn.textContent = '✅ Tersimpan!';
    setTimeout(() => { btn.textContent = '💾 Simpan ID Card'; }, 1800);
  });
}

// ───────────────────────────────────────────────
// 16. FOLDERS & MATERI BELAJAR
// ───────────────────────────────────────────────

/** Render the all-folders grid */
function renderFolders() {
  DOM.foldersGrid.innerHTML = '';
  DOM.foldersEmpty.style.display = STATE.folders.length === 0 ? '' : 'none';

  STATE.folders.forEach(folder => {
    const mats     = STATE.materials[folder.id] || [];
    const matCount = mats.length;
    const card     = document.createElement('div');
    card.className  = 'folder-card';
    card.dataset.color = folder.color;
    card.dataset.id    = folder.id;

    const preview = mats.slice(0, 3).map(m =>
      `<div class="folder-task-mini">${escHtml(m.title)}</div>`
    ).join('');

    card.innerHTML = `
      <div class="folder-tab-label">${escHtml(folder.name)}</div>
      <div class="folder-body">
        <div class="folder-icon">📁</div>
        <div class="folder-name">${escHtml(folder.name)}</div>
        <div class="folder-count">${matCount} materi</div>
        <div class="folder-tasks-mini">${preview}</div>
      </div>
      <div class="folder-actions">
        <button class="btn-task-action edit" data-id="${folder.id}" data-action="edit" title="Edit Folder">✏️</button>
        <button class="btn-task-action del"  data-id="${folder.id}" data-action="del"  title="Hapus Folder">🗑</button>
      </div>
    `;
    DOM.foldersGrid.appendChild(card);
  });
}

/** Open the detail view for a folder */
function openFolderDetail(folderId) {
  const folder = STATE.folders.find(f => f.id === folderId);
  if (!folder) return;
  STATE.currentFolderId = folderId;
  STATE.currentSubTab   = 'notes';

  DOM.folderDetailName.textContent = folder.name;
  DOM.folderDetailIcon.textContent = '📁';

  // Update folder info chips
  updateFolderInfoChips(folderId);

  // Update detail meta line
  const info = STATE.folderInfo[folderId] || {};
  const metaParts = [info.dosen, info.jadwal].filter(Boolean);
  DOM.folderDetailMeta.textContent = metaParts.length > 0 ? metaParts.join(' · ') : '—';

  // Switch views
  DOM.foldersAllView.style.display   = 'none';
  DOM.folderDetailView.style.display = '';

  // Activate first sub-tab
  DOM.folderSubTabs.forEach(t => t.classList.toggle('active', t.dataset.subtab === 'notes'));
  $$('.sub-panel').forEach(p => p.classList.remove('active'));
  DOM.subPanelNotes.classList.add('active');

  renderMaterials(folderId);
}

/** Update the info chips in the folder detail header */
function updateFolderInfoChips(folderId) {
  const info = STATE.folderInfo[folderId] || {};
  DOM.folderDosenDisplay.textContent  = info.dosen  || '—';
  DOM.folderJadwalDisplay.textContent = info.jadwal || '—';
  DOM.folderRuangDisplay.textContent  = info.ruang  || '—';
}

/** Go back to the all-folders view */
function closeFolderDetail() {
  STATE.currentFolderId = null;
  DOM.folderDetailView.style.display = 'none';
  DOM.foldersAllView.style.display   = '';
  renderFolders();
}

/** Render material cards into all three sub-panel lists */
function renderMaterials(folderId) {
  const allMats = STATE.materials[folderId] || [];

  const notes = allMats.filter(m => m.type === 'note' || !m.type); // legacy items default to note
  const files  = allMats.filter(m => m.type === 'file');
  const links  = allMats.filter(m => m.type === 'link');

  renderMaterialList(DOM.materialsList, DOM.materialsEmpty, notes);
  renderMaterialList(DOM.filesList,     DOM.filesEmpty,     files);
  renderMaterialList(DOM.linksList,     DOM.linksEmpty,     links, true);
}

/** Render a list of material items into a container */
function renderMaterialList(container, emptyEl, mats, isLinkPanel = false) {
  container.innerHTML = '';
  if (emptyEl) emptyEl.style.display = mats.length === 0 ? '' : 'none';

  const statusLabel = { paham: '✅ Sudah Paham', ulang: '🔁 Perlu Diulang', ujian: '⚠️ Penting Ujian' };
  const statusClass = { paham: 'status-badge-paham', ulang: 'status-badge-ulang', ujian: 'status-badge-ujian' };

  mats.forEach(mat => {
    const card = document.createElement('div');
    card.className  = 'material-card';
    card.dataset.id = mat.id;
    card.dataset.status = mat.status || 'paham';

    const linkHtml = mat.link
      ? `<button class="material-link-btn" data-href="${escHtml(mat.link)}" title="Buka Referensi">🔗 Buka Link</button>`
      : '';

    card.innerHTML = `
      <div class="material-card-header">
        <div class="material-title">${escHtml(mat.title)}</div>
        <span class="material-status-badge ${statusClass[mat.status] || 'status-badge-paham'}">
          ${statusLabel[mat.status] || statusLabel.paham}
        </span>
      </div>
      ${mat.notes ? `<div class="material-notes">${escHtml(mat.notes)}</div>` : ''}
      ${linkHtml}
      <div class="material-card-actions">
        <button class="btn-task-action expand" data-id="${mat.id}" title="Lihat Lebih">📖</button>
        <button class="btn-task-action edit"   data-id="${mat.id}" title="Edit">✏️</button>
        <button class="btn-task-action del"    data-id="${mat.id}" title="Hapus">🗑</button>
      </div>
    `;
    container.appendChild(card);
  });
}

/** Handle delegated clicks on any material list */
function handleMaterialListClick(e) {
  const expandBtn = e.target.closest('.btn-task-action.expand');
  const editBtn   = e.target.closest('.btn-task-action.edit');
  const delBtn    = e.target.closest('.btn-task-action.del');
  const linkBtn   = e.target.closest('.material-link-btn');

  if (expandBtn) {
    const card  = expandBtn.closest('.material-card');
    const notes = card && card.querySelector('.material-notes');
    if (notes) notes.classList.toggle('expanded');
    return;
  }
  if (editBtn)  { openEditMaterialModal(editBtn.dataset.id); return; }
  if (delBtn)   { deleteMaterial(delBtn.dataset.id); return; }
  if (linkBtn) {
    const href = linkBtn.dataset.href;
    if (href) window.open(href, '_blank', 'noopener,noreferrer');
  }
}

// ── Material type tabs ──

function setMaterialTypeActive(type) {
  STATE.selectedMaterialType = type;
  DOM.materialTypeTabs.forEach(btn => btn.classList.toggle('active', btn.dataset.type === type));

  // Show/hide notes and link fields based on type
  const showNotes = (type === 'note' || type === 'file');
  const showLink  = (type === 'link' || type === 'file');
  DOM.materialNotesGroup.style.display = showNotes ? '' : 'none';
  DOM.materialLinkGroup.style.display  = showLink  ? '' : 'none';
}

function openAddMaterialModal() {
  if (!STATE.currentFolderId) return;
  STATE.editingMaterialId = null;
  DOM.modalMaterialTitle.textContent = '📖 Materi Baru';
  DOM.materialTitle.value = '';
  DOM.materialNotes.value = '';
  DOM.materialLink.value  = '';
  setMaterialStatusActive('paham');
  setMaterialTypeActive('note');
  openModal('modalMaterial');
  setTimeout(() => DOM.materialTitle.focus(), 100);
}

function openEditMaterialModal(id) {
  const fid = STATE.currentFolderId;
  if (!fid) return;
  const mat = (STATE.materials[fid] || []).find(m => m.id === id);
  if (!mat) return;
  STATE.editingMaterialId = id;
  DOM.modalMaterialTitle.textContent = '✏️ Edit Materi';
  DOM.materialTitle.value = mat.title;
  DOM.materialNotes.value = mat.notes || '';
  DOM.materialLink.value  = mat.link  || '';
  setMaterialStatusActive(mat.status || 'paham');
  setMaterialTypeActive(mat.type || 'note');
  openModal('modalMaterial');
  setTimeout(() => DOM.materialTitle.focus(), 100);
}

function setMaterialStatusActive(status) {
  STATE.selectedMaterialStatus = status;
  DOM.materialStatusPicker.forEach(btn => btn.classList.toggle('active', btn.dataset.status === status));
}

function saveMaterial() {
  const title = DOM.materialTitle.value.trim();
  if (!title) { shakeInput(DOM.materialTitle); return; }
  const fid = STATE.currentFolderId;
  if (!fid) return;

  if (!STATE.materials[fid]) STATE.materials[fid] = [];

  const data = {
    title,
    notes:  DOM.materialNotes.value.trim(),
    link:   DOM.materialLink.value.trim(),
    status: STATE.selectedMaterialStatus,
    type:   STATE.selectedMaterialType,
  };

  if (STATE.editingMaterialId) {
    const idx = STATE.materials[fid].findIndex(m => m.id === STATE.editingMaterialId);
    if (idx !== -1) STATE.materials[fid][idx] = { ...STATE.materials[fid][idx], ...data };
  } else {
    STATE.materials[fid].unshift({ id: genId(), ...data });
  }

  saveState();
  renderMaterials(fid);
  closeModal('modalMaterial');
}

function deleteMaterial(id) {
  const fid = STATE.currentFolderId;
  if (!fid) return;
  STATE.materials[fid] = (STATE.materials[fid] || []).filter(m => m.id !== id);
  saveState();
  renderMaterials(fid);
}

// ── Folder info modal ──

function openFolderInfoModal() {
  const fid  = STATE.currentFolderId;
  if (!fid) return;
  const info = STATE.folderInfo[fid] || {};
  DOM.folderInfoDosen.value  = info.dosen  || '';
  DOM.folderInfoJadwal.value = info.jadwal || '';
  DOM.folderInfoRuang.value  = info.ruang  || '';
  openModal('modalFolderInfo');
  setTimeout(() => DOM.folderInfoDosen.focus(), 100);
}

function saveFolderInfo() {
  const fid = STATE.currentFolderId;
  if (!fid) return;
  STATE.folderInfo[fid] = {
    dosen:  DOM.folderInfoDosen.value.trim(),
    jadwal: DOM.folderInfoJadwal.value.trim(),
    ruang:  DOM.folderInfoRuang.value.trim(),
  };
  saveState();
  updateFolderInfoChips(fid);
  const info = STATE.folderInfo[fid];
  const metaParts = [info.dosen, info.jadwal].filter(Boolean);
  DOM.folderDetailMeta.textContent = metaParts.length > 0 ? metaParts.join(' · ') : '—';
  closeModal('modalFolderInfo');
}

// ── Folder CRUD ──

function openAddFolderModal() {
  STATE.editingFolderId = null;
  DOM.modalFolderTitle.textContent = '📁 Folder Baru';
  DOM.folderName.value = '';
  setFolderColorActive('blue');
  openModal('modalFolder');
  setTimeout(() => DOM.folderName.focus(), 100);
}

function openEditFolderModal(id) {
  const folder = STATE.folders.find(f => f.id === id);
  if (!folder) return;
  STATE.editingFolderId = id;
  DOM.modalFolderTitle.textContent = '✏️ Edit Folder';
  DOM.folderName.value = folder.name;
  setFolderColorActive(folder.color);
  openModal('modalFolder');
}

function setFolderColorActive(color) {
  STATE.selectedFolderColor = color;
  DOM.folderColorPicker.forEach(btn => btn.classList.toggle('active', btn.dataset.color === color));
}

function saveFolder() {
  const name = DOM.folderName.value.trim();
  if (!name) { shakeInput(DOM.folderName); return; }
  const data = { name, color: STATE.selectedFolderColor };

  if (STATE.editingFolderId) {
    const idx = STATE.folders.findIndex(f => f.id === STATE.editingFolderId);
    if (idx !== -1) STATE.folders[idx] = { ...STATE.folders[idx], ...data };
  } else {
    STATE.folders.push({ id: genId(), ...data });
  }
  saveState();
  renderFolders();
  populateFolderSelect();
  closeModal('modalFolder');
}

function deleteFolder(id) {
  STATE.tasks.forEach(t => { if (t.folderId === id) t.folderId = null; });
  delete STATE.materials[id];
  delete STATE.folderInfo[id];
  STATE.folders = STATE.folders.filter(f => f.id !== id);
  saveState();
  renderFolders();
  renderTasks();
}

function initFolders() {
  DOM.btnAddFolder.addEventListener('click', openAddFolderModal);
  DOM.btnSaveFolder.addEventListener('click', saveFolder);
  DOM.btnBackFolders.addEventListener('click', closeFolderDetail);
  DOM.btnAddMaterial.addEventListener('click', openAddMaterialModal);
  DOM.btnEditFolderInfo.addEventListener('click', openFolderInfoModal);
  DOM.btnSaveFolderInfo.addEventListener('click', saveFolderInfo);

  DOM.folderColorPicker.forEach(btn => {
    btn.addEventListener('click', () => setFolderColorActive(btn.dataset.color));
  });

  // Material type tabs in modal
  DOM.materialTypeTabs.forEach(btn => {
    btn.addEventListener('click', () => setMaterialTypeActive(btn.dataset.type));
  });

  // Material status picker
  DOM.materialStatusPicker.forEach(btn => {
    btn.addEventListener('click', () => setMaterialStatusActive(btn.dataset.status));
  });

  DOM.btnSaveMaterial.addEventListener('click', saveMaterial);
  DOM.materialTitle.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveMaterial();
  });

  // Sub-tab switching
  DOM.folderSubTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const subtab = tab.dataset.subtab;
      STATE.currentSubTab = subtab;
      DOM.folderSubTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      $$('.sub-panel').forEach(p => p.classList.remove('active'));
      const panel = $(`#subpanel-${subtab}`);
      if (panel) panel.classList.add('active');
    });
  });

  // Grid click delegation: edit/delete vs open folder
  DOM.foldersGrid.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-action="edit"]');
    const delBtn  = e.target.closest('[data-action="del"]');
    if (editBtn) { e.stopPropagation(); openEditFolderModal(editBtn.dataset.id); return; }
    if (delBtn)  { e.stopPropagation(); deleteFolder(delBtn.dataset.id); return; }

    const card = e.target.closest('.folder-card');
    if (card && card.dataset.id) openFolderDetail(card.dataset.id);
  });

  // Delegate clicks on all three material lists
  [DOM.materialsList, DOM.filesList, DOM.linksList].forEach(list => {
    list.addEventListener('click', handleMaterialListClick);
  });

  DOM.folderName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveFolder();
  });
}

// ───────────────────────────────────────────────
// 17. CONFETTI
// ───────────────────────────────────────────────
function spawnConfetti() {
  const colors = ['#F472B6','#818CF8','#34D399','#FCD34D','#60A5FA','#F87171'];
  const frag   = document.createDocumentFragment();

  for (let i = 0; i < 28; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    Object.assign(piece.style, {
      left:              `${10 + Math.random() * 80}%`,
      top:               `-${10 + Math.random() * 20}px`,
      background:        colors[Math.floor(Math.random() * colors.length)],
      width:             `${6 + Math.random() * 6}px`,
      height:            `${6 + Math.random() * 10}px`,
      borderRadius:      Math.random() > 0.5 ? '50%' : '2px',
      animationDelay:    `${Math.random() * 0.5}s`,
      animationDuration: `${0.9 + Math.random() * 0.6}s`,
    });
    frag.appendChild(piece);
  }

  DOM.confettiContainer.appendChild(frag);
  setTimeout(() => { DOM.confettiContainer.innerHTML = ''; }, 2000);
}

// ───────────────────────────────────────────────
// 18. UI HELPERS
// ───────────────────────────────────────────────

/** HTML-escape to prevent XSS */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Shake an input to signal validation error */
function shakeInput(el) {
  el.style.animation   = 'none';
  el.style.borderColor = '#EF4444';
  el.offsetHeight; // force reflow
  el.style.animation   = 'shakeInput 0.4s ease';
  el.focus();
  setTimeout(() => { el.style.borderColor = ''; el.style.animation = ''; }, 500);
}

// Inject shake keyframes
(function addShakeKeyframes() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes shakeInput {
      0%,100%{ transform: translateX(0); }
      20%    { transform: translateX(-5px); }
      40%    { transform: translateX(5px); }
      60%    { transform: translateX(-4px); }
      80%    { transform: translateX(4px); }
    }
  `;
  document.head.appendChild(style);
})();

// ───────────────────────────────────────────────
// 19. ID CARD HOVER SHIMMER (Dark mode)
// ───────────────────────────────────────────────
function initCardShimmer() {
  DOM.idCard.addEventListener('mousemove', (e) => {
    if (STATE.theme !== 'dark') return;
    const rect = DOM.idCard.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width)  * 100;
    const y = ((e.clientY - rect.top)  / rect.height) * 100;
    DOM.idCard.style.setProperty('--mouse-x', `${x}%`);
    DOM.idCard.style.setProperty('--mouse-y', `${y}%`);
    const shine = DOM.idCard.querySelector('.holo-shine');
    if (shine) {
      shine.style.background = `radial-gradient(circle at ${x}% ${y}%, rgba(56,189,248,0.18) 0%, transparent 60%)`;
    }
  });
  DOM.idCard.addEventListener('mouseleave', () => {
    const shine = DOM.idCard.querySelector('.holo-shine');
    if (shine) shine.style.background = '';
  });
}

// ───────────────────────────────────────────────
// 20. SEED DATA (first-time users only)
// ───────────────────────────────────────────────
function seedIfEmpty() {
  if (STATE.tasks.length > 0 || STATE.schedule.length > 0 || STATE.folders.length > 0) return;

  const fid1 = genId();
  const fid2 = genId();

  STATE.folders = [
    { id: fid1, name: 'Basis Data', color: 'blue' },
    { id: fid2, name: 'Pemrograman Web', color: 'pink' },
    { id: genId(), name: 'Aljabar Linear', color: 'lavender' },
  ];

  STATE.tasks = [
    { id: genId(), title: 'Baca materi Normalisasi DB',  detail: 'Halaman 45–60',           status: 'active', folderId: fid1 },
    { id: genId(), title: 'Kumpulkan tugas UAS',         detail: 'Deadline Jumat jam 23:59', status: 'urgent', folderId: fid1 },
    { id: genId(), title: 'Buat landing page responsive', detail: 'Gunakan Flexbox/Grid',   status: 'active', folderId: fid2 },
    { id: genId(), title: 'Olahraga pagi',               detail: '30 menit jogging',         status: 'done',   folderId: null },
    { id: genId(), title: 'Beli buku catatan',           detail: '',                          status: 'active', folderId: null },
  ];

  const td = todayStr();
  STATE.schedule = [
    { id: genId(), date: td, start: '07:00', end: '08:00', name: 'Sarapan & Journaling',   location: '',           note: 'Mulai hari dengan baik',  color: 'butter'   },
    { id: genId(), date: td, start: '08:30', end: '10:00', name: 'Kuliah Basis Data',       location: 'Ruang B-204', note: 'Bawa laptop',             color: 'sky'      },
    { id: genId(), date: td, start: '12:00', end: '13:00', name: 'Istirahat & Makan',       location: 'Kantin Lt.2', note: '',                        color: 'peach'    },
    { id: genId(), date: td, start: '14:00', end: '16:00', name: 'Kerja Kelompok Web',      location: 'Perpustakaan',note: 'Presentasi minggu depan', color: 'mint'     },
    { id: genId(), date: td, start: '19:30', end: '21:00', name: 'Belajar Mandiri',         location: '',            note: 'Fokus tanpa HP 📵',       color: 'lavender' },
  ];

  STATE.materials[fid1] = [
    { id: genId(), title: 'Pertemuan 1 - Intro Basis Data',  notes: 'Konsep DBMS, ERD, relasi', link: '', status: 'paham', type: 'note' },
    { id: genId(), title: 'Pertemuan 2 - Normalisasi',       notes: '1NF, 2NF, 3NF beserta contoh', link: '', status: 'ulang', type: 'note' },
    { id: genId(), title: 'Referensi SQL Tutorial',          notes: '', link: 'https://www.w3schools.com/sql/', status: 'paham', type: 'link' },
  ];

  saveState();
}

// ───────────────────────────────────────────────
// 21. BOOTSTRAP — tie everything together
// ───────────────────────────────────────────────
function init() {
  loadState();
  seedIfEmpty();

  // Apply persisted theme + font
  DOM.html.setAttribute('data-theme', STATE.theme);
  DOM.html.setAttribute('data-font',  STATE.font);
  DOM.btnFonts.forEach(b => b.classList.toggle('active', b.dataset.font === STATE.font));

  // Header
  updateHeaderDateTime();
  setInterval(updateHeaderDateTime, 60_000);

  // Init all subsystems
  initTheme();
  initFonts();
  initNav();
  initModalClosers();
  initQuickAdd();
  initTasks();
  initSchedule();
  initCalendar();
  initIpod();
  initProfile();
  initFolders();
  initCardShimmer();

  // Initial renders
  renderTasks();
  renderSchedule();
  renderFolders();
  populateProfileForm();
  renderIDCard();
  // renderCalendar() is already called inside initCalendar()
}

// Run after DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
