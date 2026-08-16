(function () {
  'use strict';

  const STORAGE_KEY = 'personalDashboard.state.v1';
  const todayStr = () => formatDate(new Date());

  function formatDate(d) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  const CATEGORY_META = {
    'Deep work': { bg: '#EEEFFE', color: '#6366F1', icon: 'DR', duration: 45 },
    'Habit': { bg: '#E8F8F1', color: '#10B981', icon: '◎', duration: 30 },
    'Personal': { bg: '#FEEFF5', color: '#F472B6', icon: 'JD', duration: 15 },
    'Finance': { bg: '#FFF3EA', color: '#F97316', icon: '✦', duration: 10 },
    'Meeting': { bg: '#EEEFFE', color: '#6366F1', icon: 'MT', duration: 30 },
  };

  function defaultState() {
    const t = todayStr();
    return {
      profile: { name: 'Maya Ellison', email: 'maya@hey.com', role: 'Product Designer', initial: 'M' },
      theme: 'light',
      tasks: [
        { id: uid(), title: 'Design review with Priya', category: 'Deep work', date: t, time: '09:30', done: false },
        { id: uid(), title: 'Morning run — 5km', category: 'Habit', date: t, time: '11:00', done: false },
        { id: uid(), title: 'Journal — weekly reflection', category: 'Personal', date: t, time: '18:00', done: false },
        { id: uid(), title: 'Pay electricity bill', category: 'Finance', date: t, time: '20:00', done: false },
      ],
      habits: [
        { id: uid(), name: 'Morning run — 5km', streak: 12, doneToday: false, lastDone: null },
        { id: uid(), name: 'Read 20 minutes', streak: 5, doneToday: false, lastDone: null },
        { id: uid(), name: 'Drink 2L water', streak: 8, doneToday: false, lastDone: null },
      ],
      journal: [],
      goals: [
        { id: uid(), name: 'Ship redesigned onboarding flow', progress: 65 },
        { id: uid(), name: 'Read 12 books this year', progress: 40 },
        { id: uid(), name: 'Run a half marathon', progress: 25 },
        { id: uid(), name: 'Save $5,000 emergency fund', progress: 80 },
      ],
      targets: { focusGoal: 6, stepGoal: 10000, stepsToday: 8840, budgetLeft: 420, bills: 3, screenTime: '2h 40m' },
      badges: 6,
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed);
    } catch (e) {
      return defaultState();
    }
  }
  function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

  let state = loadState();
  let currentView = 'dashboard';
  let searchQuery = '';
  let calMonth = new Date();
  let calSelectedDate = null;

  // ---------- Theme ----------
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.querySelectorAll('.theme-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.theme === state.theme);
    });
  }

  // ---------- Navigation ----------
  function switchView(view) {
    currentView = view;
    document.querySelectorAll('.view').forEach(el => { el.hidden = el.id !== `view-${view}`; });
    document.querySelectorAll('.menu-item').forEach(el => el.classList.toggle('active', el.dataset.view === view));
    renderAll();
  }

  // ---------- Derived data ----------
  function todaysTasks() { return state.tasks.filter(t => t.date === todayStr()); }
  function tasksForDate(date) { return state.tasks.filter(t => t.date === date); }

  function computeStats() {
    const today = todaysTasks();
    const done = today.filter(t => t.done).length;
    const total = today.length;
    const focusMinutes = state.tasks
      .filter(t => t.done && t.date === todayStr() && (t.category === 'Deep work' || t.category === 'Meeting'))
      .reduce((sum, t) => sum + (CATEGORY_META[t.category]?.duration || 30), 0);
    const focusHours = focusMinutes / 60;
    const stepsPct = clamp(Math.round((state.targets.stepsToday / state.targets.stepGoal) * 100), 0, 999);
    const dailyProgress = total ? Math.round((done / total) * 100) : 0;
    const avgStreak = state.habits.length ? state.habits.reduce((s, h) => s + h.streak, 0) / state.habits.length : 0;
    const streakScore = clamp(Math.round((avgStreak / 20) * 100), 0, 100);
    const wellnessScore = clamp(Math.round(dailyProgress * 0.4 + streakScore * 0.3 + Math.min(stepsPct, 100) * 0.3), 0, 100);
    return { done, total, focusHours, stepsPct, dailyProgress, wellnessScore };
  }

  // ---------- Renderers ----------
  function renderAll() {
    renderSidebar();
    renderHeader();
    if (currentView === 'dashboard') renderDashboard();
    if (currentView === 'inbox') renderInbox();
    if (currentView === 'calendar') renderCalendar();
    if (currentView === 'habits') renderHabits();
    if (currentView === 'journal') renderJournal();
    if (currentView === 'goals') renderGoals();
    if (currentView === 'settings') renderSettings();
    renderRightbar();
  }

  function renderSidebar() {
    document.getElementById('avatarInitial').textContent = state.profile.initial;
    document.getElementById('sidebarName').textContent = state.profile.name;
    document.getElementById('sidebarEmail').textContent = state.profile.email;
    document.getElementById('inboxBadge').textContent = state.tasks.filter(t => !t.done).length;
  }

  function renderHeader() {
    const hour = new Date().getHours();
    const g = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';
    const firstName = state.profile.name.split(' ')[0];
    document.getElementById('greeting').textContent = `${g}, ${firstName}`;
    const due = todaysTasks().filter(t => !t.done).length;
    const dateStr = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    document.getElementById('subdate').textContent = `${dateStr} — ${due} task${due === 1 ? '' : 's'} due today`;
  }

  function matchesSearch(text) {
    if (!searchQuery) return true;
    return text.toLowerCase().includes(searchQuery.toLowerCase());
  }

  function scheduleItemHTML(t) {
    const meta = CATEGORY_META[t.category] || CATEGORY_META['Personal'];
    return `
      <div class="schedule-item" data-id="${t.id}">
        <div class="sched-icon js-toggle ${t.done ? 'checked' : ''}" style="${t.done ? '' : `background:${meta.bg};color:${meta.color}`}">${t.done ? '✓' : meta.icon}</div>
        <div class="sched-body">
          <div class="sched-title ${t.done ? 'done' : ''}">${escapeHTML(t.title)}</div>
          <div class="sched-meta">${escapeHTML(t.category)}${t.date !== todayStr() ? ' · ' + t.date : ''}</div>
        </div>
        <div class="sched-time">${formatTime(t.time)}</div>
        <button class="sched-del js-del" title="Delete">×</button>
      </div>`;
  }

  function formatTime(hhmm) {
    if (!hhmm) return '';
    const [h, m] = hhmm.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = ((h + 11) % 12) + 1;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  }

  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function wireScheduleList(container) {
    container.querySelectorAll('.js-toggle').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.closest('.schedule-item').dataset.id;
        toggleTask(id);
      });
    });
    container.querySelectorAll('.js-del').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.closest('.schedule-item').dataset.id;
        deleteTask(id);
      });
    });
  }

  function toggleTask(id) {
    const t = state.tasks.find(x => x.id === id);
    if (!t) return;
    t.done = !t.done;
    if (t.category === 'Habit') syncHabitFromTask(t);
    saveState();
    renderAll();
  }
  function deleteTask(id) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveState();
    renderAll();
  }
  function syncHabitFromTask(t) {
    const h = state.habits.find(h => t.title.startsWith(h.name.split(' —')[0]) || h.name === t.title);
    if (h) setHabitDone(h.id, t.done);
  }

  function renderDashboard() {
    const stats = computeStats();
    document.getElementById('tasksDone').textContent = stats.done;
    document.getElementById('tasksTotal').textContent = ` / ${stats.total}`;
    document.getElementById('tasksBar').style.width = `${stats.total ? (stats.done / stats.total) * 100 : 0}%`;
    document.getElementById('tasksDelta').textContent = stats.total ? `${stats.dailyProgress}%` : '0%';

    document.getElementById('focusHours').textContent = stats.focusHours.toFixed(1);
    document.getElementById('focusBar').style.width = `${clamp((stats.focusHours / state.targets.focusGoal) * 100, 0, 100)}%`;

    document.getElementById('stepsVal').textContent = state.targets.stepsToday.toLocaleString();
    document.getElementById('stepsBar').style.width = `${clamp(stats.stepsPct, 0, 100)}%`;
    document.getElementById('stepsPct').textContent = `${stats.stepsPct}%`;

    document.getElementById('budgetLeft').textContent = `$${state.targets.budgetLeft}`;
    document.getElementById('billsCount').textContent = state.targets.bills;
    document.getElementById('screenTime').textContent = state.targets.screenTime;

    renderTrend();
    renderActivityBars();

    const list = document.getElementById('scheduleList');
    const today = todaysTasks()
      .filter(t => matchesSearch(t.title))
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    list.innerHTML = today.map(scheduleItemHTML).join('');
    document.getElementById('scheduleEmpty').hidden = today.length > 0;
    wireScheduleList(list);
  }

  function renderTrend() {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const now = new Date();
    const dayIdx = (now.getDay() + 6) % 7; // 0 = Mon
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - dayIdx);

    const pcts = days.map((_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      const ds = formatDate(d);
      const dayTasks = state.tasks.filter(t => t.date === ds);
      if (!dayTasks.length) return null;
      return Math.round((dayTasks.filter(t => t.done).length / dayTasks.length) * 100);
    });

    const w = 480, h = 172, padX = 20, padRight = 18, top = 20, bottom = 146;
    const n = days.length;
    const stepX = (w - padX - padRight) / (n - 1);
    const points = pcts.map((p, i) => {
      const val = p === null ? 0 : p;
      const x = padX + stepX * i;
      const y = bottom - (val / 100) * (bottom - top);
      return { x, y };
    });
    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L${points[points.length - 1].x.toFixed(1)},${bottom} L${points[0].x.toFixed(1)},${bottom} Z`;

    document.getElementById('trendLine').setAttribute('d', linePath);
    document.getElementById('trendArea').setAttribute('d', areaPath);

    const labelsG = document.getElementById('trendLabels');
    labelsG.innerHTML = points.map((p, i) => `<text x="${p.x - 10}" y="164">${days[i]}</text>`).join('');
  }

  function renderActivityBars() {
    const now = new Date();
    const dayIdx = (now.getDay() + 6) % 7;
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - dayIdx);
    const bars = [];
    let maxCount = 1;
    const counts = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      const ds = formatDate(d);
      const c = state.tasks.filter(t => t.date === ds && t.done).length;
      counts.push(c);
      maxCount = Math.max(maxCount, c);
    }
    const el = document.getElementById('activityBars');
    el.innerHTML = counts.map(c => {
      const pct = Math.max(10, Math.round((c / maxCount) * 100));
      const peak = c === maxCount && c > 0 ? ' peak' : '';
      return `<div class="${peak.trim()}" style="height:${pct}%"></div>`;
    }).join('');
  }

  function renderInbox() {
    const list = document.getElementById('inboxList');
    const items = state.tasks
      .filter(t => matchesSearch(t.title))
      .slice()
      .sort((a, b) => (a.done - b.done) || a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''));
    list.innerHTML = items.map(scheduleItemHTML).join('');
    document.getElementById('inboxEmpty').hidden = items.length > 0;
    wireScheduleList(list);
  }

  function renderCalendar() {
    const grid = document.getElementById('calGrid');
    const title = document.getElementById('calendarTitle');
    const year = calMonth.getFullYear(), month = calMonth.getMonth();
    title.textContent = calMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    const firstOfMonth = new Date(year, month, 1);
    const startOffset = firstOfMonth.getDay(); // 0 Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevDaysInMonth = new Date(year, month, 0).getDate();

    const cells = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: prevDaysInMonth - startOffset + 1 + i, outside: true, date: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(year, month, d);
      cells.push({ day: d, outside: false, date: formatDate(dateObj) });
    }
    while (cells.length % 7 !== 0) {
      const idx = cells.length - (startOffset + daysInMonth);
      cells.push({ day: idx + 1, outside: true, date: null });
    }

    grid.innerHTML = cells.map(c => {
      const hasTasks = c.date && tasksForDate(c.date).length > 0;
      const isToday = c.date === todayStr();
      const isSelected = c.date && c.date === calSelectedDate;
      return `<div class="cal-cell ${c.outside ? 'outside' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" data-date="${c.date || ''}">
        <span>${c.day}</span>
        ${hasTasks ? '<span class="cal-dot"></span>' : ''}
      </div>`;
    }).join('');

    grid.querySelectorAll('.cal-cell').forEach(cell => {
      cell.addEventListener('click', () => {
        if (!cell.dataset.date) return;
        calSelectedDate = cell.dataset.date;
        renderCalendar();
      });
    });

    const dayPanel = document.getElementById('calDayPanel');
    if (calSelectedDate) {
      dayPanel.hidden = false;
      document.getElementById('calDayTitle').textContent = `Tasks — ${calSelectedDate}`;
      const list = document.getElementById('calDayList');
      const items = tasksForDate(calSelectedDate);
      list.innerHTML = items.map(scheduleItemHTML).join('') || '<div class="empty-state">No tasks on this day.</div>';
      wireScheduleList(list);
    } else {
      dayPanel.hidden = true;
    }
  }

  function setHabitDone(id, doneVal) {
    const h = state.habits.find(x => x.id === id);
    if (!h) return;
    const t = todayStr();
    if (doneVal && h.lastDone !== t) {
      h.streak += 1;
      h.lastDone = t;
      h.doneToday = true;
    } else if (!doneVal && h.lastDone === t) {
      h.streak = Math.max(0, h.streak - 1);
      h.lastDone = null;
      h.doneToday = false;
    }
  }

  function renderHabits() {
    const list = document.getElementById('habitsList');
    const items = state.habits.filter(h => matchesSearch(h.name));
    list.innerHTML = items.map(h => `
      <div class="habit-row" data-id="${h.id}">
        <button class="habit-check ${h.doneToday ? 'done' : ''}">${h.doneToday ? '✓' : ''}</button>
        <div class="habit-body">
          <div class="habit-name">${escapeHTML(h.name)}</div>
          <div class="habit-streak">Streak: ${h.streak} day${h.streak === 1 ? '' : 's'}</div>
        </div>
        <button class="habit-del" title="Delete">×</button>
      </div>`).join('');
    document.getElementById('habitsEmpty').hidden = items.length > 0;

    list.querySelectorAll('.habit-check').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.closest('.habit-row').dataset.id;
        const h = state.habits.find(x => x.id === id);
        setHabitDone(id, !h.doneToday);
        saveState();
        renderAll();
      });
    });
    list.querySelectorAll('.habit-del').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.closest('.habit-row').dataset.id;
        state.habits = state.habits.filter(h => h.id !== id);
        saveState();
        renderAll();
      });
    });
  }

  function renderJournal() {
    const list = document.getElementById('journalList');
    const items = state.journal.filter(j => matchesSearch(j.text)).slice().reverse();
    list.innerHTML = items.map(j => `
      <div class="journal-entry" data-id="${j.id}">
        <div class="journal-date">${new Date(j.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</div>
        <div class="journal-text">${escapeHTML(j.text)}</div>
      </div>`).join('');
    document.getElementById('journalEmpty').hidden = items.length > 0;
  }

  function renderGoals() {
    const list = document.getElementById('goalsList');
    const items = state.goals.filter(g => matchesSearch(g.name));
    list.innerHTML = items.map(g => `
      <div class="goal-row" data-id="${g.id}">
        <div class="goal-top">
          <div class="goal-name">${escapeHTML(g.name)}</div>
          <div class="goal-pct">${g.progress}%</div>
        </div>
        <div class="goal-bar"><div class="goal-bar-fill" style="width:${g.progress}%"></div></div>
        <div class="goal-actions">
          <button class="js-minus">− 10%</button>
          <button class="js-plus">+ 10%</button>
          <button class="js-del">Delete</button>
        </div>
      </div>`).join('');
    document.getElementById('goalsEmpty').hidden = items.length > 0;

    list.querySelectorAll('.goal-row').forEach(row => {
      const id = row.dataset.id;
      row.querySelector('.js-plus').addEventListener('click', () => adjustGoal(id, 10));
      row.querySelector('.js-minus').addEventListener('click', () => adjustGoal(id, -10));
      row.querySelector('.js-del').addEventListener('click', () => {
        state.goals = state.goals.filter(g => g.id !== id);
        saveState(); renderAll();
      });
    });
  }
  function adjustGoal(id, delta) {
    const g = state.goals.find(x => x.id === id);
    if (!g) return;
    g.progress = clamp(g.progress + delta, 0, 100);
    saveState();
    renderAll();
  }

  function renderSettings() {
    document.getElementById('settingsName').value = state.profile.name;
    document.getElementById('settingsEmail').value = state.profile.email;
    document.getElementById('settingsRole').value = state.profile.role;
    document.getElementById('settingsFocusGoal').value = state.targets.focusGoal;
    document.getElementById('settingsStepGoal').value = state.targets.stepGoal;
    document.getElementById('settingsStepsToday').value = state.targets.stepsToday;
  }

  function renderRightbar() {
    document.getElementById('profileInitial').textContent = state.profile.initial;
    document.getElementById('profileName').textContent = state.profile.name;
    document.getElementById('profileRole').textContent = `${state.profile.role} · Focused`;

    const totalStreak = state.habits.reduce((s, h) => s + h.streak, 0);
    const bestStreak = state.habits.reduce((m, h) => Math.max(m, h.streak), 0);
    document.getElementById('streakVal').textContent = bestStreak;
    document.getElementById('doneVal').textContent = state.tasks.filter(t => t.done).length;
    document.getElementById('badgesVal').textContent = state.badges;

    document.getElementById('goalsActiveCount').textContent = `${state.goals.filter(g => g.progress < 100).length} active this quarter`;

    const stats = computeStats();
    const ringC = 2 * Math.PI * 54;
    document.getElementById('progressRing').setAttribute('stroke-dasharray', `${(ringC * stats.dailyProgress / 100).toFixed(1)} ${ringC.toFixed(1)}`);
    document.getElementById('progressPct').textContent = `${stats.dailyProgress}%`;

    const gaugeC = Math.PI * 72;
    document.getElementById('gaugeArc').setAttribute('stroke-dasharray', `${(gaugeC * stats.wellnessScore / 100).toFixed(1)} ${gaugeC.toFixed(1)}`);
    document.getElementById('wellnessVal').textContent = stats.wellnessScore;
    document.getElementById('wellnessSub').textContent = stats.wellnessScore >= 70 ? 'Balanced · trending up' : stats.wellnessScore >= 40 ? 'Steady' : 'Needs attention';
  }

  // ---------- Modal ----------
  const overlay = document.getElementById('taskModalOverlay');
  function openTaskModal() {
    document.getElementById('taskTitleInput').value = '';
    document.getElementById('taskCategoryInput').value = 'Deep work';
    document.getElementById('taskTimeInput').value = '09:00';
    document.getElementById('taskDateInput').value = todayStr();
    overlay.hidden = false;
    document.getElementById('taskTitleInput').focus();
  }
  function closeTaskModal() { overlay.hidden = true; }
  function saveNewTask() {
    const title = document.getElementById('taskTitleInput').value.trim();
    if (!title) { document.getElementById('taskTitleInput').focus(); return; }
    const category = document.getElementById('taskCategoryInput').value;
    const time = document.getElementById('taskTimeInput').value || '09:00';
    const date = document.getElementById('taskDateInput').value || todayStr();
    state.tasks.push({ id: uid(), title, category, time, date, done: false });
    saveState();
    closeTaskModal();
    renderAll();
  }

  // ---------- Event wiring ----------
  function init() {
    applyTheme();

    document.querySelectorAll('.menu-item').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    document.querySelectorAll('[data-view].view-all-link, [data-view].quick-link').forEach(btn => {
      btn.addEventListener('click', (e) => { e.preventDefault(); switchView(btn.dataset.view); });
    });

    document.querySelectorAll('.theme-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        state.theme = btn.dataset.theme;
        saveState();
        applyTheme();
      });
    });

    document.getElementById('addTaskBtn').addEventListener('click', openTaskModal);
    document.getElementById('taskCancelBtn').addEventListener('click', closeTaskModal);
    document.getElementById('taskSaveBtn').addEventListener('click', saveNewTask);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeTaskModal(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !overlay.hidden) closeTaskModal();
      if (e.key === 'Enter' && !overlay.hidden && document.activeElement.tagName !== 'SELECT') saveNewTask();
    });

    document.getElementById('searchInput').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderAll();
    });

    document.getElementById('calPrev').addEventListener('click', () => { calMonth.setMonth(calMonth.getMonth() - 1); renderCalendar(); });
    document.getElementById('calNext').addEventListener('click', () => { calMonth.setMonth(calMonth.getMonth() + 1); renderCalendar(); });
    document.getElementById('calToday').addEventListener('click', () => { calMonth = new Date(); calSelectedDate = todayStr(); renderCalendar(); });

    document.getElementById('addHabitBtn').addEventListener('click', () => {
      const name = prompt('Habit name:');
      if (!name) return;
      state.habits.push({ id: uid(), name: name.trim(), streak: 0, doneToday: false, lastDone: null });
      saveState(); renderAll();
    });

    document.getElementById('addGoalBtn').addEventListener('click', () => {
      const name = prompt('Goal name:');
      if (!name) return;
      state.goals.push({ id: uid(), name: name.trim(), progress: 0 });
      saveState(); renderAll();
    });

    document.getElementById('journalSaveBtn').addEventListener('click', () => {
      const input = document.getElementById('journalInput');
      const text = input.value.trim();
      if (!text) return;
      state.journal.push({ id: uid(), date: new Date().toISOString(), text });
      input.value = '';
      saveState(); renderAll();
    });

    ['settingsName', 'settingsEmail', 'settingsRole'].forEach(id => {
      document.getElementById(id).addEventListener('change', (e) => {
        const key = id.replace('settings', '').toLowerCase();
        state.profile[key] = e.target.value;
        state.profile.initial = state.profile.name.trim().charAt(0).toUpperCase() || 'U';
        saveState(); renderAll();
      });
    });
    document.getElementById('settingsFocusGoal').addEventListener('change', (e) => {
      state.targets.focusGoal = clamp(Number(e.target.value) || 1, 1, 16);
      saveState(); renderAll();
    });
    document.getElementById('settingsStepGoal').addEventListener('change', (e) => {
      state.targets.stepGoal = clamp(Number(e.target.value) || 1000, 1000, 100000);
      saveState(); renderAll();
    });
    document.getElementById('settingsStepsToday').addEventListener('change', (e) => {
      state.targets.stepsToday = clamp(Number(e.target.value) || 0, 0, 100000);
      saveState(); renderAll();
    });

    document.getElementById('resetDataBtn').addEventListener('click', () => {
      if (!confirm('Reset all dashboard data? This cannot be undone.')) return;
      state = defaultState();
      saveState();
      applyTheme();
      renderAll();
    });

    switchView('dashboard');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
