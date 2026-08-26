/**
 * PharmaShift - نظام إدارة دوام وورديات الصيدلية
 * Production React 18:
 * - Direct A4 Printing (Zero blank pages) & High-Def Single-Page PDF
 * - Cascade Employee Deletion (auto-removes all shifts & leaves)
 * - Clear Employee Schedule (Per-Week or Full-Month)
 * - Live Colleague Shift Conflict Alert & Strict Same-Person Collision Prevention
 * - Multi-Day Weekly Shift Assignment & Full Employee Selection
 */

(function() {
  const { useState, useEffect, useMemo, useRef, createElement: e } = React;

  // ================= TIME OVERLAP & CONFLICT DETECTION HELPERS =================
  function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  function checkTimeOverlap(start1, end1, start2, end2) {
    if (!start1 || !end1 || !start2 || !end2) return false;
    let s1 = timeToMinutes(start1);
    let e1 = timeToMinutes(end1);
    if (e1 <= s1) e1 += 24 * 60; // overnight shift

    let s2 = timeToMinutes(start2);
    let e2 = timeToMinutes(end2);
    if (e2 <= s2) e2 += 24 * 60; // overnight shift

    return Math.max(s1, s2) < Math.min(e1, e2);
  }

  function calculateHours(start, end) {
    if (!start || !end) return 0;
    let sMin = timeToMinutes(start);
    let eMin = timeToMinutes(end);
    if (eMin <= sMin) eMin += 24 * 60;
    return Math.round(((eMin - sMin) / 60) * 10) / 10;
  }

  // ================= SVG ICON COMPONENT =================
  function Icon({ name, className = 'w-4 h-4', size = 16 }) {
    const icons = {
      'medical': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M12 2v20M2 12h20' })
      ),
      'calendar': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('rect', { x: 3, y: 4, width: 18, height: 18, rx: 2, ry: 2 }),
        e('line', { x1: 16, y1: 2, x2: 16, y2: 6 }),
        e('line', { x1: 8, y1: 2, x2: 8, y2: 6 }),
        e('line', { x1: 3, y1: 10, x2: 21, y2: 10 })
      ),
      'calendar-check': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('rect', { x: 3, y: 4, width: 18, height: 18, rx: 2, ry: 2 }),
        e('line', { x1: 16, y1: 2, x2: 16, y2: 6 }),
        e('line', { x1: 8, y1: 2, x2: 8, y2: 6 }),
        e('line', { x1: 3, y1: 10, x2: 21, y2: 10 }),
        e('polyline', { points: '9 16 11 18 15 13' })
      ),
      'table-cells': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('rect', { x: 3, y: 3, width: 18, height: 18, rx: 2 }),
        e('path', { d: 'M3 9h18M3 15h18M9 3v18M15 3v18' })
      ),
      'users': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2' }),
        e('circle', { cx: 9, cy: 7, r: 4 }),
        e('path', { d: 'M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' })
      ),
      'user-doctor': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2' }),
        e('circle', { cx: 12, cy: 7, r: 4 }),
        e('path', { d: 'M12 11v6M9 14h6' })
      ),
      'user-plus': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2' }),
        e('circle', { cx: 8.5, cy: 7, r: 4 }),
        e('line', { x1: 20, y1: 8, x2: 20, y2: 14 }),
        e('line', { x1: 23, y1: 11, x2: 17, y2: 11 })
      ),
      'user-check': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2' }),
        e('circle', { cx: 8.5, cy: 7, r: 4 }),
        e('polyline', { points: '17 11 19 13 23 9' })
      ),
      'handshake': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0' }),
        e('path', { d: 'M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2' }),
        e('path', { d: 'M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8' }),
        e('path', { d: 'M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15' })
      ),
      'chart': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('line', { x1: 18, y1: 20, x2: 18, y2: 10 }),
        e('line', { x1: 12, y1: 20, x2: 12, y2: 4 }),
        e('line', { x1: 6, y1: 20, x2: 6, y2: 14 })
      ),
      'print': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('polyline', { points: '6 9 6 2 18 2 18 9' }),
        e('path', { d: 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2' }),
        e('rect', { x: 6, y: 14, width: 12, height: 8 })
      ),
      'pdf': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' }),
        e('polyline', { points: '14 2 14 8 20 8' }),
        e('line', { x1: 16, y1: 13, x2: 8, y2: 13 }),
        e('line', { x1: 16, y1: 17, x2: 8, y2: 17 }),
        e('polyline', { points: '10 9 9 9 8 9' })
      ),
      'download': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }),
        e('polyline', { points: '7 10 12 15 17 10' }),
        e('line', { x1: 12, y1: 15, x2: 12, y2: 3 })
      ),
      'gear': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('circle', { cx: 12, cy: 12, r: 3 }),
        e('path', { d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z' })
      ),
      'plus': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('line', { x1: 12, y1: 5, x2: 12, y2: 19 }),
        e('line', { x1: 5, y1: 12, x2: 19, y2: 12 })
      ),
      'plus-circle': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('circle', { cx: 12, cy: 12, r: 10 }),
        e('line', { x1: 12, y1: 8, x2: 12, y2: 16 }),
        e('line', { x1: 8, y1: 12, x2: 16, y2: 12 })
      ),
      'pen': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z' })
      ),
      'trash': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('polyline', { points: '3 6 5 6 21 6' }),
        e('path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' })
      ),
      'clock': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('circle', { cx: 12, cy: 12, r: 10 }),
        e('polyline', { points: '12 6 12 12 16 14' })
      ),
      'plane': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z' })
      ),
      'sparkles': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'm12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z' })
      ),
      'check': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M22 11.08V12a10 10 0 1 1-5.93-9.14' }),
        e('polyline', { points: '22 4 12 14.01 9 11.01' })
      ),
      'warning': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('circle', { cx: 12, cy: 12, r: 10 }),
        e('line', { x1: 12, y1: 8, x2: 12, y2: 12 }),
        e('line', { x1: 12, y1: 16, x2: 12.01, y2: 16 })
      ),
      'info': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('circle', { cx: 12, cy: 12, r: 10 }),
        e('line', { x1: 12, y1: 16, x2: 12, y2: 12 }),
        e('line', { x1: 12, y1: 8, x2: 12.01, y2: 8 })
      ),
      'close': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('line', { x1: 18, y1: 6, x2: 6, y2: 18 }),
        e('line', { x1: 6, y1: 6, x2: 18, y2: 18 })
      ),
      'search': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('circle', { cx: 11, cy: 11, r: 8 }),
        e('line', { x1: 21, y1: 21, x2: 16.65, y2: 16.65 })
      ),
      'database': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('ellipse', { cx: 12, cy: 5, rx: 9, ry: 3 }),
        e('path', { d: 'M21 12c0 1.66-4 3-9 3s-9-1.34-9-3' }),
        e('path', { d: 'M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5' })
      ),
      'export': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }),
        e('polyline', { points: '17 8 12 3 7 8' }),
        e('line', { x1: 12, y1: 3, x2: 12, y2: 15 })
      ),
      'import': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }),
        e('polyline', { points: '7 10 12 15 17 10' }),
        e('line', { x1: 12, y1: 15, x2: 12, y2: 3 })
      ),
      'refresh': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('polyline', { points: '23 4 23 10 17 10' }),
        e('polyline', { points: '1 20 1 14 7 14' }),
        e('path', { d: 'M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15' })
      ),
      'sun': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('circle', { cx: 12, cy: 12, r: 5 }),
        e('line', { x1: 12, y1: 1, x2: 12, y2: 3 }),
        e('line', { x1: 12, y1: 21, x2: 12, y2: 23 }),
        e('line', { x1: 4.22, y1: 4.22, x2: 5.64, y2: 5.64 }),
        e('line', { x1: 18.36, y1: 18.36, x2: 19.78, y2: 19.78 }),
        e('line', { x1: 1, y1: 12, x2: 3, y2: 12 }),
        e('line', { x1: 21, y1: 12, x2: 23, y2: 12 }),
        e('line', { x1: 4.22, y1: 19.78, x2: 5.64, y2: 18.36 }),
        e('line', { x1: 18.36, y1: 5.64, x2: 19.78, y2: 4.22 })
      ),
      'moon': e('svg', { className: `app-icon ${className}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        e('path', { d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z' })
      )
    };

    return icons[name] || e('span', { className: 'inline-block w-4 h-4' });
  }

  // Arabic Constants
  const ARABIC_MONTHS = [
    "يناير (1)", "فبراير (2)", "مارس (3)", "أبريل (4)", "مايو (5)", "يونيو (6)",
    "يوليو (7)", "أغسطس (8)", "سبتمبر (9)", "أكتوبر (10)", "نوفمبر (11)", "ديسمبر (12)"
  ];
  const ARABIC_DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const ARABIC_DAYS_SHORT = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

  // Default Initial Data
  const DEFAULT_DATA = {
    pharmacyInfo: {
      name: "صيدلية الشفاء النموذجية",
      branch: "الفرع الرئيسي - شارع الجامعة",
      managerName: "د. أحمد خليل (الصيدلي المدير)",
      phone: "01012345678",
      operatingHours: "24 ساعة يومياً على مدار الأسبوع",
      notes: "يرجى الالتزام التام بمواعيد تسليم واستلام الوردية والتوقيع في السجل الرسمي."
    },
    shiftPresets: [
      { id: "morning", name: "صباحي (أ)", start: "08:00", end: "16:00", hours: 8, color: "#10b981", code: "ص1" },
      { id: "evening", name: "مسائي (ب)", start: "16:00", end: "00:00", hours: 8, color: "#0284c7", code: "م1" },
      { id: "night", name: "ليلي (سهر)", start: "00:00", end: "08:00", hours: 8, color: "#6366f1", code: "ل1" },
      { id: "mid", name: "وسط (مساند)", start: "12:00", end: "20:00", hours: 8, color: "#f59e0b", code: "و1" },
      { id: "part_morning", name: "فترة صباحية", start: "08:00", end: "14:00", hours: 6, color: "#14b8a6", code: "ف1" },
      { id: "part_evening", name: "فترة مسائية", start: "18:00", end: "22:00", hours: 4, color: "#8b5cf6", code: "ف2" }
    ],
    employees: [
      { id: "emp_1", name: "د. محمود عبد الرحمن", role: "صيدلي أول", roleType: "pharmacist", targetHours: 192, phone: "01123456780", color: "#059669", active: true },
      { id: "emp_2", name: "د. سارة المنشاوي", role: "صيدلي", roleType: "pharmacist", targetHours: 192, phone: "01234567891", color: "#0284c7", active: true },
      { id: "emp_3", name: "د. عمر الفاروق", role: "صيدلي مسائي/ليلي", roleType: "pharmacist", targetHours: 192, phone: "01098765432", color: "#7c3aed", active: true },
      { id: "emp_4", name: "أ. خالد النجار", role: "مساعد صيدلي / محضر", roleType: "assistant", targetHours: 208, phone: "01155443322", color: "#d97706", active: true },
      { id: "emp_5", name: "أ. طارق عبد العليم", role: "كاشير ومساعد", roleType: "assistant", targetHours: 208, phone: "01066778899", color: "#0d9488", active: true },
      { id: "emp_6", name: "عم مسعود إبراهيم", role: "مسؤول خدمات ونظافة وترتيب", roleType: "worker", targetHours: 208, phone: "01211223344", color: "#475569", active: true }
    ],
    leaves: [
      { id: "leave_1", employeeId: "emp_2", date: "2026-08-10", reason: "إجازة اعتيادية", substituteEmployeeId: "emp_1", hoursCovered: 8, note: "تغطية وردية الصباح بالتبادل" },
      { id: "leave_2", employeeId: "emp_4", date: "2026-08-18", reason: "ظرف طارئ", substituteEmployeeId: "emp_5", hoursCovered: 8, note: "تعويض وردية المساء" }
    ]
  };

  function generateInitialShifts() {
    const shifts = [];
    const year = 2026;
    const month = 8;
    const daysInMonth = 31;

    for (let d = 1; d <= daysInMonth; d++) {
      const dayStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayOfWeek = new Date(year, month - 1, d).getDay();

      if (dayOfWeek !== 5) {
        if (d !== 10) {
          shifts.push({ id: `sh_${shifts.length + 1}`, date: dayStr, employeeId: "emp_1", presetId: "morning", shiftName: "صباحي", start: "08:00", end: "16:00", hours: 8, isCompensation: false });
          if (dayOfWeek === 1 && d <= 20) {
            shifts.push({ id: `sh_${shifts.length + 1}`, date: dayStr, employeeId: "emp_1", presetId: "part_evening", shiftName: "مسائي مساند", start: "18:00", end: "22:00", hours: 4, isCompensation: false });
          }
        } else {
          shifts.push({ id: `sh_${shifts.length + 1}`, date: dayStr, employeeId: "emp_1", presetId: "morning", shiftName: "صباحي (تعويض)", start: "08:00", end: "16:00", hours: 8, isCompensation: true, substitutedFor: "emp_2" });
        }
      }

      if (dayOfWeek !== 4 && dayOfWeek !== 5 && d !== 10) {
        shifts.push({ id: `sh_${shifts.length + 1}`, date: dayStr, employeeId: "emp_2", presetId: "evening", shiftName: "مسائي", start: "16:00", end: "00:00", hours: 8, isCompensation: false });
      }

      if (dayOfWeek !== 2) {
        shifts.push({ id: `sh_${shifts.length + 1}`, date: dayStr, employeeId: "emp_3", presetId: "night", shiftName: "ليلي", start: "00:00", end: "08:00", hours: 8, isCompensation: false });
      }

      if (dayOfWeek !== 5 && d !== 18) {
        shifts.push({ id: `sh_${shifts.length + 1}`, date: dayStr, employeeId: "emp_4", presetId: "morning", shiftName: "صباحي", start: "09:00", end: "17:00", hours: 8, isCompensation: false });
      }

      if (dayOfWeek !== 1) {
        if (d === 18) {
          shifts.push({ id: `sh_${shifts.length + 1}`, date: dayStr, employeeId: "emp_5", presetId: "evening", shiftName: "مسائي (تعويض)", start: "16:00", end: "00:00", hours: 8, isCompensation: true, substitutedFor: "emp_4" });
        } else {
          shifts.push({ id: `sh_${shifts.length + 1}`, date: dayStr, employeeId: "emp_5", presetId: "evening", shiftName: "مسائي", start: "16:00", end: "00:00", hours: 8, isCompensation: false });
        }
      }

      if (dayOfWeek !== 5) {
        shifts.push({ id: `sh_${shifts.length + 1}`, date: dayStr, employeeId: "emp_6", presetId: "part_morning", shiftName: "صباحي ومساندة", start: "08:00", end: "16:00", hours: 8, isCompensation: false });
      }
    }
    return shifts;
  }

  // ================= MAIN REACT APP COMPONENT =================
  function App() {
    const [currentTab, setCurrentTab] = useState('matrix');
    const [selectedYear, setSelectedYear] = useState(2026);
    const [selectedMonth, setSelectedMonth] = useState(8);
    const [selectedRoleFilter, setSelectedRoleFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedWeekIndex, setSelectedWeekIndex] = useState(0);
    const [pdfSelectedEmployeeId, setPdfSelectedEmployeeId] = useState('all');

    // Dark Mode state
    const [isDarkMode, setIsDarkMode] = useState(() => {
      return localStorage.getItem('pharmashift_dark_mode') === 'true';
    });

    useEffect(() => {
      if (isDarkMode) {
        document.body.classList.add('dark-mode');
        localStorage.setItem('pharmashift_dark_mode', 'true');
      } else {
        document.body.classList.remove('dark-mode');
        localStorage.setItem('pharmashift_dark_mode', 'false');
      }
    }, [isDarkMode]);

    const [pharmacyInfo, setPharmacyInfo] = useState(DEFAULT_DATA.pharmacyInfo);
    const [shiftPresets, setShiftPresets] = useState(DEFAULT_DATA.shiftPresets);
    const [employees, setEmployees] = useState(DEFAULT_DATA.employees);
    const [leaves, setLeaves] = useState(DEFAULT_DATA.leaves);
    const [shifts, setShifts] = useState([]);

    const [toast, setToast] = useState({ message: '', type: 'success' });
    const showToast = (message, type = 'success') => {
      setToast({ message, type });
      setTimeout(() => setToast({ message: '', type: 'success' }), 4000);
    };

    // Modal state for day cell management
    const [dayModal, setDayModal] = useState({ open: false, employeeId: null, dateStr: null, dayName: null, weekDays: [] });
    const [employeeModal, setEmployeeModal] = useState({ open: false, data: null });
    const [leaveModal, setLeaveModal] = useState({ open: false, data: null });
    const [presetModal, setPresetModal] = useState({ open: false, data: null });
    const [batchModal, setBatchModal] = useState({ open: false });

    // Load LocalStorage
    useEffect(() => {
      const saved = localStorage.getItem('pharmashift_react_v5');
      if (saved) {
        try {
          const p = JSON.parse(saved);
          if (p.pharmacyInfo) setPharmacyInfo(p.pharmacyInfo);
          if (p.shiftPresets) setShiftPresets(p.shiftPresets);
          if (p.employees) setEmployees(p.employees);
          if (p.leaves) setLeaves(p.leaves);
          if (p.shifts) {
            setShifts(p.shifts);
            return;
          }
        } catch (err) {
          console.error("Parse error", err);
        }
      }
      setShifts(generateInitialShifts());
    }, []);

    // Save LocalStorage
    const isFirst = useRef(true);
    useEffect(() => {
      if (isFirst.current) {
        isFirst.current = false;
        return;
      }
      const payload = { pharmacyInfo, shiftPresets, employees, leaves, shifts };
      localStorage.setItem('pharmashift_react_v5', JSON.stringify(payload));
    }, [pharmacyInfo, shiftPresets, employees, leaves, shifts]);

    // Days in current month
    const daysInMonth = useMemo(() => {
      const totalDays = new Date(selectedYear, selectedMonth, 0).getDate();
      const list = [];
      for (let d = 1; d <= totalDays; d++) {
        const dateObj = new Date(selectedYear, selectedMonth - 1, d);
        const dayOfWeekIndex = dateObj.getDay();
        const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        list.push({
          dayNumber: d,
          dateStr: dateStr,
          dayOfWeekIndex: dayOfWeekIndex,
          dayName: ARABIC_DAYS[dayOfWeekIndex],
          dayShort: ARABIC_DAYS_SHORT[dayOfWeekIndex],
          isFriday: dayOfWeekIndex === 5
        });
      }
      return list;
    }, [selectedYear, selectedMonth]);

    const filteredEmployees = useMemo(() => {
      return employees.filter(emp => {
        if (!emp.active && currentTab !== 'staff') return false;
        if (selectedRoleFilter !== 'all' && emp.roleType !== selectedRoleFilter) return false;
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          return emp.name.toLowerCase().includes(q) || emp.role.toLowerCase().includes(q);
        }
        return true;
      });
    }, [employees, selectedRoleFilter, searchQuery, currentTab]);

    const getEmployeeById = (id) => employees.find(e => e.id === id) || { name: 'غير محدد', role: '', color: '#64748b' };
    const getPresetById = (id) => shiftPresets.find(p => p.id === id);

    const getShiftsForCell = (empId, dateStr) => shifts.filter(s => s.employeeId === empId && s.date === dateStr);
    const getLeaveForCell = (empId, dateStr) => leaves.find(l => l.employeeId === empId && l.date === dateStr);
    const getDailyShifts = (dateStr) => shifts.filter(s => s.date === dateStr);

    const getEmployeeStats = (empId) => {
      const monthDates = new Set(daysInMonth.map(d => d.dateStr));
      const empShifts = shifts.filter(s => s.employeeId === empId && monthDates.has(s.date));
      const empLeaves = leaves.filter(l => l.employeeId === empId && monthDates.has(l.date));
      const compShifts = empShifts.filter(s => s.isCompensation);

      const actualHours = empShifts.reduce((sum, s) => sum + (Number(s.hours) || 0), 0);
      const compensationHours = compShifts.reduce((sum, s) => sum + (Number(s.hours) || 0), 0);
      const emp = getEmployeeById(empId);
      const targetHours = Number(emp.targetHours) || 192;
      const balance = actualHours - targetHours;

      return {
        totalShifts: empShifts.length,
        actualHours: Math.round(actualHours * 10) / 10,
        targetHours,
        compensationHours: Math.round(compensationHours * 10) / 10,
        leaveDaysCount: empLeaves.length,
        balance: Math.round(balance * 10) / 10,
        balanceClass: balance >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
      };
    };

    const monthlyTotals = useMemo(() => {
      let totalAssignedHours = 0;
      let totalTargetHours = 0;
      let totalCompHours = 0;
      let totalLeaves = 0;

      filteredEmployees.forEach(emp => {
        const stats = getEmployeeStats(emp.id);
        totalAssignedHours += stats.actualHours;
        totalTargetHours += stats.targetHours;
        totalCompHours += stats.compensationHours;
        totalLeaves += stats.leaveDaysCount;
      });

      return {
        totalAssignedHours: Math.round(totalAssignedHours * 10) / 10,
        totalTargetHours,
        totalCompHours: Math.round(totalCompHours * 10) / 10,
        totalLeaves
      };
    }, [filteredEmployees, shifts, leaves, daysInMonth]);

    const weeklyData = useMemo(() => {
      const weeks = [];
      let currentWeek = [];
      daysInMonth.forEach((day, index) => {
        currentWeek.push(day);
        if (day.dayOfWeekIndex === 6 || index === daysInMonth.length - 1) {
          weeks.push(currentWeek);
          currentWeek = [];
        }
      });
      return weeks;
    }, [daysInMonth]);

    // Handle shift addition with STRICT SAME-PERSON TIME OVERLAP PREVENTION
    const handleSaveShift = (shiftData, targetDates = null) => {
      if (!shiftData.employeeId) {
        showToast("يرجى اختيار الموظف أولاً", "error");
        return;
      }

      const calculated = calculateHours(shiftData.start, shiftData.end);
      const datesToApply = targetDates && targetDates.length > 0 ? targetDates : [shiftData.date];

      // 1. STRICT CHECK: Prevent same-person overlapping shifts on any selected day
      for (const dStr of datesToApply) {
        const existingEmployeeShifts = shifts.filter(s => s.employeeId === shiftData.employeeId && s.date === dStr && s.id !== shiftData.id);
        const hasCollision = existingEmployeeShifts.some(existing => checkTimeOverlap(shiftData.start, shiftData.end, existing.start, existing.end));

        if (hasCollision) {
          const emp = getEmployeeById(shiftData.employeeId);
          showToast(`⛔ لا يمكن إسناد الوردية: الموظف (${emp.name}) لديه وردية متعارضة في نفس التوقيت في يوم (${dStr})!`, "error");
          return;
        }
      }

      // 2. Perform Save / Update
      if (datesToApply.length === 1 && shiftData.id) {
        const shiftToSave = { ...shiftData, hours: calculated };
        setShifts(prev => prev.map(s => s.id === shiftToSave.id ? shiftToSave : s));
        showToast("تم تحديث الوردية بنجاح", "success");
      } else {
        const newShifts = datesToApply.map(dStr => ({
          ...shiftData,
          id: `sh_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          date: dStr,
          hours: calculated
        }));

        setShifts(prev => [...prev, ...newShifts]);
        showToast(
          datesToApply.length > 1 
            ? `تم إسناد الوردية بنجاح لـ (${getEmployeeById(shiftData.employeeId).name}) على ${datesToApply.length} أيام!`
            : `تمت إضافة الوردية للجدول بنجاح`,
          "success"
        );
      }
    };

    const handleDeleteShift = (shiftId) => {
      setShifts(prev => prev.filter(s => s.id !== shiftId));
      showToast("تم حذف الوردية", "info");
    };

    // CASCADE DELETE EMPLOYEE (AUTOMATICALLY REMOVES ALL SHIFTS & LEAVES)
    const handleDeleteEmployee = (empId) => {
      const emp = getEmployeeById(empId);
      if (confirm(`هل أنت متأكد من حذف الموظف (${emp.name})؟\n⚠️ سيتم تلقائياً مسح وحذف كافة الورديات والإجازات وساعات التعويض المسندة له في الجداول.`)) {
        setEmployees(prev => prev.filter(e => e.id !== empId));
        setShifts(prev => prev.filter(s => s.employeeId !== empId && s.substitutedFor !== empId));
        setLeaves(prev => prev.filter(l => l.employeeId !== empId && l.substituteEmployeeId !== empId));
        showToast(`تم حذف الموظف (${emp.name}) وكافة بيانات وردياته من الجداول بنجاح`, "info");
      }
    };

    // CLEAR EMPLOYEE SHIFTS FOR SPECIFIC WEEK OR FULL MONTH
    const handleClearEmployeeShifts = (empId, mode, customWeekDays = null) => {
      const emp = getEmployeeById(empId);
      if (mode === 'week') {
        const targetDays = customWeekDays || weeklyData[selectedWeekIndex] || [];
        const dateSet = new Set(targetDays.map(d => d.dateStr));
        if (confirm(`هل أنت متأكد من مسح جميع دوامات (${emp.name}) لهذا الأسبوع فقط؟`)) {
          setShifts(prev => prev.filter(s => !(s.employeeId === empId && dateSet.has(s.date))));
          showToast(`تم مسح دوام (${emp.name}) للأسبوع المحدد`, "info");
        }
      } else if (mode === 'month') {
        const monthDates = new Set(daysInMonth.map(d => d.dateStr));
        if (confirm(`هل أنت متأكد من مسح دوام (${emp.name}) لشهر ${ARABIC_MONTHS[selectedMonth - 1]} ${selectedYear} كاملاً؟`)) {
          setShifts(prev => prev.filter(s => !(s.employeeId === empId && monthDates.has(s.date))));
          showToast(`تم مسح كافة دوامات (${emp.name}) للشهر بالكامل`, "info");
        }
      }
    };

    const handleSaveEmployee = (empData) => {
      if (!empData.name) {
        showToast("يرجى إدخال اسم الموظف", "error");
        return;
      }
      if (empData.id) {
        setEmployees(prev => prev.map(e => e.id === empData.id ? empData : e));
        showToast("تم تحديث بيانات الموظف", "success");
      } else {
        const newEmp = { ...empData, id: `emp_${Date.now()}` };
        setEmployees(prev => [...prev, newEmp]);
        showToast("تمت إضافة الموظف بنجاح", "success");
      }
      setEmployeeModal({ open: false, data: null });
    };

    const handleSaveLeave = (leaveData) => {
      if (!leaveData.employeeId || !leaveData.date) {
        showToast("يرجى اختيار الموظف والتاريخ", "error");
        return;
      }
      if (leaveData.id) {
        setLeaves(prev => prev.map(l => l.id === leaveData.id ? leaveData : l));
        showToast("تم تعديل الإجازة بنجاح", "success");
      } else {
        const newLeave = { ...leaveData, id: `leave_${Date.now()}` };
        setLeaves(prev => [...prev, newLeave]);

        if (newLeave.substituteEmployeeId) {
          const originalEmp = getEmployeeById(newLeave.employeeId);
          const compShift = {
            id: `sh_comp_${Date.now()}`,
            date: newLeave.date,
            employeeId: newLeave.substituteEmployeeId,
            presetId: 'custom',
            shiftName: `تعويض عن (${originalEmp.name})`,
            start: "08:00",
            end: "16:00",
            hours: Number(newLeave.hoursCovered) || 8,
            isCompensation: true,
            substitutedFor: newLeave.employeeId,
            note: `تغطية إجازة: ${newLeave.reason}`
          };
          setShifts(prev => [...prev, compShift]);
        }
        showToast("تم تسجيل الإجازة وإسناد ساعات التعويض للبديل", "success");
      }
      setLeaveModal({ open: false, data: null });
    };

    const handleDeleteLeave = (leaveId) => {
      setLeaves(prev => prev.filter(l => l.id !== leaveId));
      showToast("تم حذف سجل الإجازة", "info");
    };

    const handleSavePreset = (presetData) => {
      if (!presetData.name) {
        showToast("يرجى إدخال اسم القالب", "error");
        return;
      }
      const hrs = calculateHours(presetData.start, presetData.end);
      const updated = { ...presetData, hours: hrs };
      if (updated.id) {
        setShiftPresets(prev => prev.map(p => p.id === updated.id ? updated : p));
        showToast("تم تحديث قالب الوردية", "success");
      } else {
        setShiftPresets(prev => [...prev, { ...updated, id: `pre_${Date.now()}` }]);
        showToast("تمت إضافة قالب الوردية", "success");
      }
      setPresetModal({ open: false, data: null });
    };

    const handleDeletePreset = (presetId) => {
      if (confirm("هل تريد حذف هذا القالب؟")) {
        setShiftPresets(prev => prev.filter(p => p.id !== presetId));
        showToast("تم حذف القالب", "info");
      }
    };

    const handleBatchAssign = (batchData) => {
      const { employeeId, presetId, daysOfWeek, startDay, endDay } = batchData;
      const preset = getPresetById(presetId);
      if (!preset || !employeeId) {
        showToast("يرجى تحديد الموظف والقالب", "error");
        return;
      }

      const newShiftsToAdd = [];
      daysInMonth.forEach(d => {
        if (d.dayNumber >= startDay && d.dayNumber <= endDay) {
          if (daysOfWeek.includes(d.dayOfWeekIndex)) {
            const hasConflict = shifts.some(s => s.employeeId === employeeId && s.date === d.dateStr && checkTimeOverlap(preset.start, preset.end, s.start, s.end));
            if (!hasConflict) {
              newShiftsToAdd.push({
                id: `sh_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
                date: d.dateStr,
                employeeId: employeeId,
                presetId: preset.id,
                shiftName: preset.name,
                start: preset.start,
                end: preset.end,
                hours: preset.hours,
                isCompensation: false
              });
            }
          }
        }
      });

      setShifts(prev => [...prev, ...newShiftsToAdd]);
      setBatchModal({ open: false });
      showToast(`تمت إضافة ${newShiftsToAdd.length} وردية تلقائياً بنجاح`, "success");
    };

    const handleClearCurrentMonth = () => {
      if (confirm(`هل أنت متأكد من مسح جميع الورديات لشهر ${ARABIC_MONTHS[selectedMonth - 1]} ${selectedYear}؟`)) {
        const monthDates = new Set(daysInMonth.map(d => d.dateStr));
        setShifts(prev => prev.filter(s => !monthDates.has(s.date)));
        showToast("تم مسح جدول الشهر الحالي", "info");
      }
    };

    // WIPE ALL DATA TO START FRESH (REQUESTED BY USER)
    const handleWipeAllData = () => {
      const confirmFirst = confirm("⚠️ تحذير: هل أنت متأكد من رغبتك في مسح كافة البيانات بالكامل والبدء من جديد؟\nسيتم حذف جميع الموظفين، الورديات، الإجازات، وتصفير البرنامج بالكامل.");
      if (confirmFirst) {
        const confirmSecond = confirm("⚠️ تأكيد نهائي: هل توافق على مسح كل شيء؟ لا يمكن التراجع عن هذه الخطوة.");
        if (confirmSecond) {
          setEmployees([]);
          setShifts([]);
          setLeaves([]);
          setPharmacyInfo({
            name: "صيدلية جديدة",
            branch: "الفرع الرئيسي",
            managerName: "الصيدلي المدير المسؤول",
            phone: "",
            operatingHours: "24 ساعة",
            notes: ""
          });
          localStorage.removeItem('pharmashift_react_v5');
          localStorage.removeItem('pharmashift_react_v4');
          showToast("تم مسح كافة البيانات بالكامل! يمكنك الآن البدء بإدخال بياناتك من الصفر.", "info");
          setCurrentTab('staff');
        }
      }
    };

    const handleExportJSON = () => {
      const payload = { pharmacyInfo, shiftPresets, employees, leaves, shifts, exportDate: new Date().toISOString() };
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(payload, null, 2));
      const a = document.createElement('a');
      a.href = dataStr;
      a.download = `دوام_${(pharmacyInfo.name || 'الصيدلية').replace(/\s+/g, '_')}_${selectedYear}_${selectedMonth}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast("تم تنزيل ملف النسخة الاحتياطية بنجاح", "success");
    };

    const handleImportJSON = (event) => {
      const file = event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          if (parsed.employees && parsed.shifts) {
            if (parsed.pharmacyInfo) setPharmacyInfo(parsed.pharmacyInfo);
            if (parsed.shiftPresets) setShiftPresets(parsed.shiftPresets);
            if (parsed.employees) setEmployees(parsed.employees);
            if (parsed.leaves) setLeaves(parsed.leaves);
            if (parsed.shifts) setShifts(parsed.shifts);
            showToast("تم استيراد البيانات بنجاح!", "success");
          } else {
            showToast("الملف غير صالح للبيانات", "error");
          }
        } catch (err) {
          showToast("خطأ أثناء قراءة ملف JSON", "error");
        }
      };
      reader.readAsText(file);
    };

    // DIRECT PRINT (A4 ZERO BLANK PAGES)
    const handleDirectPrint = () => {
      if (currentTab !== 'pdf') {
        setCurrentTab('pdf');
        setTimeout(() => {
          window.print();
        }, 300);
      } else {
        window.print();
      }
    };

    const handleDownloadPDF = () => {
      const element = document.getElementById('pdf-report-container');
      if (!element) {
        showToast("تعذر العثور على تقرير الـ PDF", "error");
        return;
      }
      showToast("جاري تجهيز وتصدير جدول الـ PDF...", "info");

      const opt = {
        margin: [4, 4, 4, 4],
        filename: pdfSelectedEmployeeId === 'all' 
          ? `دوام_الكادر_${(pharmacyInfo.name || 'الصيدلية').replace(/\s+/g, '_')}_${selectedMonth}_${selectedYear}.pdf`
          : `دوام_${getEmployeeById(pdfSelectedEmployeeId).name.replace(/\s+/g, '_')}_${selectedMonth}_${selectedYear}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      if (window.html2pdf) {
        window.html2pdf().set(opt).from(element).save().then(() => {
          showToast("تم تنزيل ملف الـ PDF بنجاح!", "success");
        }).catch(err => {
          console.error(err);
          handleDirectPrint();
        });
      } else {
        handleDirectPrint();
      }
    };

    const pdfTargetEmployees = useMemo(() => {
      if (pdfSelectedEmployeeId === 'all') {
        return filteredEmployees;
      }
      return filteredEmployees.filter(e => e.id === pdfSelectedEmployeeId);
    }, [filteredEmployees, pdfSelectedEmployeeId]);

    // Split month days into two columns for the single-page A4 layout
    const splitDays = useMemo(() => {
      const mid = Math.ceil(daysInMonth.length / 2);
      return {
        col1: daysInMonth.slice(0, mid),
        col2: daysInMonth.slice(mid)
      };
    }, [daysInMonth]);

    // Render tree - FULL WIDTH LAYOUT
    return e('div', { className: 'min-h-screen flex flex-col w-full' },
      
      // Toast Notification
      toast.message && e('div', {
        className: `toast-container fixed bottom-5 left-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl text-white font-bold text-sm border animate-bounce ${
          toast.type === 'success' ? 'bg-emerald-600 border-emerald-500' :
          toast.type === 'error' ? 'bg-rose-600 border-rose-500' : 'bg-sky-600 border-sky-500'
        }`
      },
        e(Icon, { name: toast.type === 'success' ? 'check' : toast.type === 'error' ? 'warning' : 'info', className: 'text-white' }),
        e('span', null, toast.message)
      ),

      // FULL-WIDTH HEADER & TOP BAR
      e('header', { className: 'bg-header-gradient text-white shadow-lg sticky top-0 z-40 no-print w-full' },
        e('div', { className: 'w-full px-4 sm:px-6 lg:px-8' },
          e('div', { className: 'flex items-center justify-between h-16 sm:h-20' },
            e('div', { className: 'flex items-center gap-3' },
              e('div', { className: 'w-11 h-11 rounded-2xl bg-white bg-opacity-20 border border-white border-opacity-30 flex items-center justify-center text-white text-2xl shadow-inner' },
                e(Icon, { name: 'medical', className: 'text-white', size: 24 })
              ),
              e('div', null,
                e('div', { className: 'flex items-center gap-2' },
                  e('h1', { className: 'text-xl sm:text-2xl font-black tracking-tight text-white' }, pharmacyInfo.name || 'دوام الصيدلية'),
                  e('span', { className: 'text-xs font-semibold px-2 py-0.5 rounded-full bg-white bg-opacity-20 text-white border border-white border-opacity-30' }, 'React 18')
                ),
                e('p', { className: 'text-xs text-white opacity-80 font-medium' }, pharmacyInfo.branch || 'إدارة الورديات والإجازات')
              )
            ),
            e('div', { className: 'flex items-center gap-2 sm:gap-3' },
              
              // DARK MODE TOGGLE BUTTON
              e('button', {
                onClick: () => setIsDarkMode(prev => !prev),
                title: isDarkMode ? 'التبديل إلى الوضع الفاتح (Light Mode)' : 'التبديل إلى الوضع الداكن (Dark Mode)',
                className: `px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-md transition-all flex items-center gap-2 border ${
                  isDarkMode ? 'bg-amber-400 text-slate-950 border-amber-300 hover:bg-amber-300' : 'bg-slate-900 bg-opacity-40 text-white border-white border-opacity-30 hover:bg-opacity-60'
                }`
              },
                e(Icon, { name: isDarkMode ? 'sun' : 'moon', className: isDarkMode ? 'text-slate-950' : 'text-amber-300', size: 16 }),
                e('span', { className: 'hidden md:inline' }, isDarkMode ? 'الوضع الفاتح' : 'الوضع الداكن')
              ),

              e('button', {
                onClick: () => setCurrentTab('pdf'),
                className: 'px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md transition-all flex items-center gap-2'
              },
                e(Icon, { name: 'pdf', className: 'text-white' }),
                e('span', { className: 'hidden sm:inline' }, 'تصدير PDF (جداول الموظفين)')
              ),
              e('button', {
                onClick: () => setLeaveModal({
                  open: true,
                  data: {
                    employeeId: employees[0]?.id || '',
                    date: `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`,
                    reason: 'إجازة اعتيادية',
                    substituteEmployeeId: '',
                    hoursCovered: 8,
                    note: ''
                  }
                }),
                className: 'px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md transition-all flex items-center gap-2'
              },
                e(Icon, { name: 'plane', className: 'text-white' }),
                e('span', { className: 'hidden sm:inline' }, 'تسجيل إجازة')
              ),
              e('button', {
                onClick: () => setDayModal({
                  open: true,
                  employeeId: employees[0]?.id || '',
                  dateStr: `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`,
                  dayName: 'الأحد',
                  weekDays: weeklyData[0] || []
                }),
                className: 'px-3.5 py-2 bg-white text-emerald-800 hover:bg-slate-100 rounded-xl font-bold text-xs sm:text-sm shadow-md transition-all flex items-center gap-2'
              },
                e(Icon, { name: 'plus', className: 'text-emerald-800' }),
                e('span', null, 'إسناد ورديات')
              )
            )
          ),

          // FULL-WIDTH NAVIGATION TABS
          e('div', { className: 'flex items-center gap-1 sm:gap-2 overflow-x-auto pb-2 pt-1 border-t border-white border-opacity-20 scrollbar-none text-xs sm:text-sm font-semibold' },
            [
              { id: 'matrix', label: 'الجدول الشهري المجمع', icon: 'table-cells' },
              { id: 'weekly', label: 'الجدول الأسبوعي', icon: 'calendar-check' },
              { id: 'staff', label: `الكادر والموظفون (${employees.length})`, icon: 'user-doctor' },
              { id: 'leaves', label: `الإجازات والتعويضات (${leaves.length})`, icon: 'handshake' },
              { id: 'stats', label: 'إحصائيات وساعات العمل', icon: 'chart' },
              { id: 'pdf', label: 'طباعة وتصدير PDF (الجدول المبسط)', icon: 'print' },
              { id: 'settings', label: 'إعدادات الصيدلية والنسخ', icon: 'gear' }
            ].map(tab => (
              e('button', {
                key: tab.id,
                onClick: () => setCurrentTab(tab.id),
                className: `px-3.5 py-1.5 rounded-lg flex items-center gap-2 whitespace-nowrap transition-all ${
                  currentTab === tab.id ? 'bg-white text-emerald-800 shadow-md font-black' : 'text-white hover:bg-white hover:bg-opacity-20'
                }`
              },
                e(Icon, { name: tab.icon, className: currentTab === tab.id ? 'text-emerald-800' : 'text-white' }),
                e('span', null, tab.label)
              )
            ))
          )
        )
      ),

      // FULL-WIDTH MAIN CONTENT AREA (NO `no-print` WRAPPER)
      e('main', { className: 'flex-1 w-full px-4 sm:px-6 lg:px-8 py-6' },
        
        // Filter Bar (hidden in print)
        e('div', { className: 'bg-white rounded-2xl shadow-sm border border-slate-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4 w-full no-print' },
          e('div', { className: 'flex items-center gap-3' },
            e('div', { className: 'flex items-center gap-1.5 bg-slate-100 px-3 py-2 rounded-xl border border-slate-200' },
              e(Icon, { name: 'calendar', className: 'text-emerald-600' }),
              e('span', { className: 'text-xs font-bold text-slate-500' }, 'الشهر:'),
              e('select', {
                value: selectedMonth,
                onChange: ev => setSelectedMonth(Number(ev.target.value)),
                className: 'bg-transparent font-bold text-slate-800 text-sm outline-none cursor-pointer'
              },
                ARABIC_MONTHS.map((m, idx) => e('option', { key: idx, value: idx + 1 }, m))
              )
            ),
            e('div', { className: 'flex items-center gap-1.5 bg-slate-100 px-3 py-2 rounded-xl border border-slate-200' },
              e('span', { className: 'text-xs font-bold text-slate-500' }, 'السنة:'),
              e('select', {
                value: selectedYear,
                onChange: ev => setSelectedYear(Number(ev.target.value)),
                className: 'bg-transparent font-bold text-slate-800 text-sm outline-none cursor-pointer'
              },
                [2025, 2026, 2027, 2028].map(y => e('option', { key: y, value: y }, y))
              )
            )
          ),

          e('div', { className: 'flex items-center gap-3 flex-wrap text-xs font-bold' },
            e('div', { className: 'bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5' },
              e(Icon, { name: 'clock', className: 'text-emerald-600' }),
              e('span', null, 'إجمالي الساعات المجدولة:'),
              e('span', { className: 'text-emerald-700 font-extrabold' }, `${monthlyTotals.totalAssignedHours} ساعة`)
            ),
            e('div', { className: 'bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5' },
              e(Icon, { name: 'handshake', className: 'text-amber-600' }),
              e('span', null, 'ساعات التعويض:'),
              e('span', { className: 'text-amber-700 font-extrabold' }, `${monthlyTotals.totalCompHours} ساعة`)
            ),
            e('div', { className: 'bg-sky-50 text-sky-800 border border-sky-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5' },
              e(Icon, { name: 'users', className: 'text-sky-600' }),
              e('span', null, 'الكادر:'),
              e('span', { className: 'text-sky-700 font-extrabold' }, `${filteredEmployees.length} فرد`)
            )
          ),

          e('div', { className: 'flex items-center gap-2' },
            e('button', {
              onClick: () => setBatchModal({ open: true }),
              className: 'px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5'
            },
              e(Icon, { name: 'sparkles', className: 'text-indigo-600' }),
              e('span', null, 'التوزيع التلقائي للأيام')
            ),
            e('button', {
              onClick: handleClearCurrentMonth,
              className: 'px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5'
            },
              e(Icon, { name: 'trash', className: 'text-rose-600' }),
              e('span', null, 'مسح الشهر')
            )
          )
        ),

        // TAB 1: MONTHLY MATRIX
        currentTab === 'matrix' && e('div', { className: 'space-y-4 w-full no-print' },
          e('div', { className: 'flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200' },
            e('div', { className: 'flex items-center gap-4 flex-wrap' },
              e('span', { className: 'font-bold text-slate-600' }, 'دليل الورديات:'),
              shiftPresets.map(preset => e('div', { key: preset.id, className: 'flex items-center gap-1.5' },
                e('span', { className: 'w-3.5 h-3.5 rounded-full inline-block', style: { backgroundColor: preset.color } }),
                e('span', { className: 'font-semibold text-slate-700' }, `${preset.name} (${preset.start} - ${preset.end})`)
              )),
              e('div', { className: 'flex items-center gap-1.5' },
                e('span', { className: 'px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-xs font-extrabold border border-amber-300' }, 'بديل/تعويض'),
                e('span', { className: 'text-slate-600' }, 'تغطية زميل')
              ),
              e('div', { className: 'flex items-center gap-1.5' },
                e('span', { className: 'px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-xs font-extrabold border border-rose-300' }, 'إجازة'),
                e('span', { className: 'text-slate-600' }, 'مجاز')
              )
            ),
            e('div', { className: 'text-emerald-800 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200' },
              '💡 يمكنك إضافة وردية أو ورديتين أو 3 لنفس الشخص في اليوم بالنقر على الخانة'
            )
          ),

          e('div', { className: 'bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden w-full' },
            e('div', { className: 'overflow-x-auto max-h-[70vh] w-full' },
              e('table', { className: 'w-full text-center border-collapse text-xs' },
                e('thead', null,
                  e('tr', { className: 'bg-slate-100 border-b border-slate-200 text-slate-700 font-bold sticky top-0 z-30' },
                    e('th', { className: 'p-3 sticky-col-header min-w-[200px] text-right border-l border-slate-200 shadow-sm bg-slate-100' }, 'الموظف / اليوم'),
                    daysInMonth.map(day => e('th', {
                      key: day.dayNumber,
                      className: `p-2 min-w-[65px] border-l border-slate-200 ${day.isFriday ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-700'}`
                    },
                      e('div', { className: 'font-bold text-sm' }, day.dayNumber),
                      e('div', { className: 'text-xs opacity-80' }, day.dayShort)
                    )),
                    e('th', { className: 'p-3 min-w-[85px] bg-emerald-50 text-emerald-800 border-l border-slate-200' }, 'مجموع الساعات')
                  )
                ),
                e('tbody', { className: 'divide-y divide-slate-100 font-medium' },
                  filteredEmployees.map(emp => {
                    const stats = getEmployeeStats(emp.id);
                    return e('tr', { key: emp.id, className: 'hover:bg-slate-50 transition-colors' },
                      e('td', { className: 'p-2.5 sticky-col text-right border-l border-slate-200 shadow-sm bg-white' },
                        e('div', { className: 'flex items-center gap-2' },
                          e('span', { className: 'w-3 h-3 rounded-full flex-shrink-0', style: { backgroundColor: emp.color } }),
                          e('div', { className: 'truncate' },
                            e('div', { className: 'font-bold text-slate-800 text-xs' }, emp.name),
                            e('div', { className: 'text-xs text-slate-500 flex items-center gap-1' },
                              e('span', null, emp.role),
                              e('span', null, '•'),
                              e('span', null, `مستهدف: ${emp.targetHours}س`)
                            )
                          )
                        )
                      ),
                      daysInMonth.map(day => {
                        const cellShifts = getShiftsForCell(emp.id, day.dateStr);
                        const cellLeave = getLeaveForCell(emp.id, day.dateStr);
                        const dayTotalHours = cellShifts.reduce((s, sh) => s + (Number(sh.hours) || 0), 0);

                        return e('td', {
                          key: day.dayNumber,
                          className: `p-1 border-l border-slate-100 align-top relative group min-h-[60px] cursor-pointer ${day.isFriday ? 'bg-rose-50/50' : ''}`,
                          onClick: () => setDayModal({
                            open: true,
                            employeeId: emp.id,
                            dateStr: day.dateStr,
                            dayName: day.dayName,
                            weekDays: daysInMonth
                          })
                        },
                          e('div', { className: 'min-h-[50px] flex flex-col gap-1 justify-center items-center' },
                            cellLeave && e('div', { className: 'w-full px-1 py-0.5 bg-rose-100 text-rose-700 text-xs font-bold rounded border border-rose-200 text-center' }, 'إجازة'),
                            cellShifts.map((sh, sIdx) => {
                              const preset = getPresetById(sh.presetId);
                              return e('div', {
                                key: sh.id,
                                className: 'w-full px-1 py-0.5 rounded text-[11px] font-bold text-white shadow-xs flex items-center justify-between transition-transform hover:scale-105',
                                style: { backgroundColor: preset ? preset.color : emp.color }
                              },
                                e('span', { className: 'truncate text-[10px]' }, `${sh.start?.split(':')[0]}-${sh.end?.split(':')[0]}`),
                                e('span', { className: 'text-[9px] bg-black bg-opacity-20 px-1 rounded' }, `${sh.hours}س`)
                              );
                            }),
                            cellShifts.length > 1 && e('div', { className: 'text-[9px] font-black text-emerald-800 bg-emerald-100 px-1 rounded-sm' },
                              `المجموع: ${dayTotalHours}س`
                            ),
                            cellShifts.length === 0 && !cellLeave && e('div', { className: 'opacity-0 group-hover:opacity-100 text-slate-300 hover:text-emerald-600 transition-opacity' },
                              e(Icon, { name: 'plus', className: 'text-slate-400 hover:text-emerald-600' })
                            )
                          )
                        );
                      }),
                      e('td', { className: 'p-2 border-l border-slate-200 bg-slate-50 font-bold text-center' },
                        e('div', { className: 'text-xs font-black text-slate-800' }, `${stats.actualHours} س`),
                        e('div', { className: `text-xs ${stats.balanceClass}` }, stats.balance >= 0 ? `+${stats.balance}` : stats.balance)
                      )
                    );
                  })
                )
              )
            )
          )
        ),

        // TAB 2: WEEKLY VIEW
        currentTab === 'weekly' && e('div', { className: 'space-y-4 w-full no-print' },
          e('div', { className: 'flex items-center gap-2 overflow-x-auto bg-white p-3 rounded-2xl border border-slate-200 shadow-sm w-full' },
            e('span', { className: 'text-xs font-bold text-slate-500 ml-2' }, 'اختر الأسبوع:'),
            weeklyData.map((week, wIdx) => e('button', {
              key: wIdx,
              onClick: () => setSelectedWeekIndex(wIdx),
              className: `px-4 py-2 rounded-xl text-xs transition-all flex items-center gap-2 ${
                selectedWeekIndex === wIdx ? 'bg-emerald-600 text-white font-bold shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`
            },
              e(Icon, { name: 'calendar-check', className: selectedWeekIndex === wIdx ? 'text-white' : 'text-slate-600' }),
              e('span', null, `الأسبوع ${wIdx + 1} (${week[0].dayNumber} - ${week[week.length - 1].dayNumber} ${ARABIC_MONTHS[selectedMonth - 1]})`)
            ))
          ),
          e('div', { className: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3 w-full' },
            (weeklyData[selectedWeekIndex] || []).map(day => {
              const dayShifts = getDailyShifts(day.dateStr);
              return e('div', {
                key: day.dayNumber,
                className: `bg-white rounded-2xl border shadow-sm flex flex-col h-full overflow-hidden ${day.isFriday ? 'border-rose-200' : 'border-slate-200'}`
              },
                e('div', {
                  className: `p-3 border-b flex items-center justify-between ${day.isFriday ? 'bg-rose-50 text-rose-800 border-rose-100' : 'bg-slate-50 text-slate-800 border-slate-100'}`
                },
                  e('div', null,
                    e('h3', { className: 'font-black text-sm' }, day.dayName),
                    e('p', { className: 'text-xs opacity-75' }, `${day.dayNumber} ${ARABIC_MONTHS[selectedMonth - 1]}`)
                  ),
                  e('button', {
                    onClick: () => setDayModal({
                      open: true,
                      employeeId: employees[0]?.id || '',
                      dateStr: day.dateStr,
                      dayName: day.dayName,
                      weekDays: weeklyData[selectedWeekIndex] || []
                    }),
                    title: 'إضافة وردية واختيار الموظف والأيام',
                    className: 'px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 text-xs font-bold shadow'
                  },
                    e(Icon, { name: 'plus', className: 'text-white' }),
                    e('span', { className: 'text-[11px]' }, 'إسناد')
                  )
                ),
                e('div', { className: 'p-3 space-y-2 flex-1 overflow-y-auto' },
                  dayShifts.map(sh => {
                    const emp = getEmployeeById(sh.employeeId);
                    return e('div', {
                      key: sh.id,
                      className: 'p-2.5 rounded-xl border text-xs relative cursor-pointer hover:shadow transition',
                      style: { borderRight: `4px solid ${emp.color}`, backgroundColor: '#f8fafc' },
                      onClick: () => setDayModal({
                        open: true,
                        employeeId: emp.id,
                        dateStr: day.dateStr,
                        dayName: day.dayName,
                        weekDays: weeklyData[selectedWeekIndex] || []
                      })
                    },
                      e('div', { className: 'flex items-center justify-between mb-1' },
                        e('span', { className: 'font-bold text-slate-800 text-xs' }, emp.name),
                        e('span', { className: 'text-xs px-1.5 py-0.5 rounded font-black text-white', style: { backgroundColor: emp.color } }, `${sh.hours} س`)
                      ),
                      e('div', { className: 'flex items-center justify-between text-xs text-slate-600' },
                        e('span', { className: 'font-semibold' }, sh.shiftName),
                        e('span', { className: 'font-mono text-xs' }, `${sh.start} - ${sh.end}`)
                      ),
                      sh.isCompensation && e('div', { className: 'mt-1 text-xs text-amber-700 bg-amber-50 p-1 rounded font-bold flex items-center gap-1 border border-amber-200' },
                        e(Icon, { name: 'refresh', className: 'text-amber-600' }),
                        e('span', null, `تعويض عن: ${getEmployeeById(sh.substitutedFor).name}`)
                      )
                    );
                  }),
                  dayShifts.length === 0 && e('div', { className: 'h-24 flex flex-col items-center justify-center text-slate-400 text-xs text-center border border-dashed rounded-xl' },
                    e(Icon, { name: 'clock', className: 'text-slate-400 mb-1', size: 20 }),
                    e('span', null, 'لا توجد ورديات')
                  )
                )
              );
            })
          )
        ),

        // TAB 3: STAFF (WITH RESET SHIFTS & CASCADE DELETE)
        currentTab === 'staff' && e('div', { className: 'space-y-4 w-full no-print' },
          e('div', { className: 'flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm w-full' },
            e('div', { className: 'flex items-center gap-3' },
              e('div', { className: 'relative flex items-center' },
                e('input', {
                  type: 'text',
                  value: searchQuery,
                  onChange: ev => setSearchQuery(ev.target.value),
                  placeholder: 'بحث باسم الموظف أو المسمى...',
                  className: 'w-64 pl-8 pr-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500'
                }),
                e('div', { className: 'absolute left-2.5 top-2.5 text-slate-400' },
                  e(Icon, { name: 'search', className: 'text-slate-400' })
                )
              ),
              e('select', {
                value: selectedRoleFilter,
                onChange: ev => setSelectedRoleFilter(ev.target.value),
                className: 'px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold outline-none cursor-pointer'
              },
                e('option', { value: 'all' }, 'كل الوظائف (صيادلة وعمال ومساعدين)'),
                e('option', { value: 'pharmacist' }, 'صيادلة فقط'),
                e('option', { value: 'assistant' }, 'مساعدو صيادلة وكاشير'),
                e('option', { value: 'worker' }, 'عمال ومسؤولو خدمات')
              )
            ),
            e('button', {
              onClick: () => setEmployeeModal({ open: true, data: { name: '', role: 'صيدلي', roleType: 'pharmacist', targetHours: 192, phone: '', color: '#059669', active: true } }),
              className: 'px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow transition'
            },
              e(Icon, { name: 'user-plus', className: 'text-white' }),
              e('span', null, 'إضافة موظف جديد')
            )
          ),
          e('div', { className: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full' },
            filteredEmployees.map(emp => {
              const stats = getEmployeeStats(emp.id);
              return e('div', {
                key: emp.id,
                className: 'bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between relative overflow-hidden'
              },
                e('div', { className: 'absolute top-0 right-0 left-0 h-1.5', style: { backgroundColor: emp.color } }),
                e('div', null,
                  e('div', { className: 'flex items-start justify-between gap-3 mb-3' },
                    e('div', { className: 'flex items-center gap-3' },
                      e('div', { className: 'w-12 h-12 rounded-2xl flex items-center justify-center text-white text-lg font-black shadow', style: { backgroundColor: emp.color } },
                        emp.name.charAt(0)
                      ),
                      e('div', null,
                        e('h3', { className: 'font-extrabold text-sm text-slate-900' }, emp.name),
                        e('span', {
                          className: `text-xs font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                            emp.roleType === 'pharmacist' ? 'bg-emerald-100 text-emerald-800' :
                            emp.roleType === 'assistant' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                          }`
                        }, emp.role)
                      )
                    ),
                    e('div', { className: 'flex items-center gap-1' },
                      e('button', {
                        onClick: () => setEmployeeModal({ open: true, data: emp }),
                        title: 'تعديل بيانات الموظف',
                        className: 'w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center text-xs'
                      }, e(Icon, { name: 'pen', className: 'text-slate-600' })),
                      e('button', {
                        onClick: () => handleDeleteEmployee(emp.id),
                        title: 'حذف الموظف مع كافة وردياته وإجازاته من الجدول',
                        className: 'w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center text-xs'
                      }, e(Icon, { name: 'trash', className: 'text-rose-600' }))
                    )
                  ),
                  e('div', { className: 'space-y-1.5 text-xs text-slate-600 border-t pt-3 border-slate-100' },
                    e('div', { className: 'flex items-center justify-between' },
                      e('span', { className: 'text-slate-400' }, 'رقم الهاتف:'),
                      e('span', { className: 'font-mono font-bold' }, emp.phone || 'غير مسجل')
                    ),
                    e('div', { className: 'flex items-center justify-between' },
                      e('span', { className: 'text-slate-400' }, 'الساعات المستهدفة:'),
                      e('span', { className: 'font-bold text-slate-800' }, `${emp.targetHours} ساعة`)
                    ),
                    e('div', { className: 'flex items-center justify-between' },
                      e('span', { className: 'text-slate-400' }, 'ساعات هذا الشهر:'),
                      e('span', { className: 'font-bold text-emerald-600' }, `${stats.actualHours} ساعة`)
                    )
                  ),

                  // Clear shifts shortcuts
                  e('div', { className: 'mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-2 text-[11px]' },
                    e('button', {
                      onClick: () => handleClearEmployeeShifts(emp.id, 'week'),
                      className: 'px-2 py-1 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 rounded-lg font-bold border transition'
                    }, 'مسح دوام أسبوع'),
                    e('button', {
                      onClick: () => handleClearEmployeeShifts(emp.id, 'month'),
                      className: 'px-2 py-1 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 rounded-lg font-bold border transition'
                    }, 'مسح دوام الشهر كامل')
                  )
                ),
                e('div', { className: 'mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs' },
                  e('button', {
                    onClick: () => setDayModal({
                      open: true,
                      employeeId: emp.id,
                      dateStr: `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`,
                      dayName: 'الأحد',
                      weekDays: daysInMonth
                    }),
                    className: 'text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1'
                  },
                    e(Icon, { name: 'plus-circle', className: 'text-emerald-700' }),
                    e('span', null, 'إسناد ورديات')
                  ),
                  e('button', {
                    onClick: () => setLeaveModal({
                      open: true,
                      data: {
                        employeeId: emp.id,
                        date: `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`,
                        reason: 'إجازة اعتيادية',
                        substituteEmployeeId: '',
                        hoursCovered: 8,
                        note: ''
                      }
                    }),
                    className: 'text-amber-600 hover:text-amber-700 font-bold flex items-center gap-1'
                  },
                    e(Icon, { name: 'plane', className: 'text-amber-600' }),
                    e('span', null, 'تسجيل إجازة')
                  )
                )
              );
            }),
            filteredEmployees.length === 0 && e('div', { className: 'col-span-3 p-12 bg-white rounded-2xl border text-center text-slate-400' },
              e(Icon, { name: 'users', className: 'text-slate-300 mx-auto mb-2', size: 32 }),
              e('p', { className: 'font-bold text-sm text-slate-600' }, 'لا يوجد موظفون مسجلون حالياً.'),
              e('p', { className: 'text-xs text-slate-400 mt-1' }, 'اضغط على زر "إضافة موظف جديد" في الأعلى للبدء بإضافة طاقم عمل صيدليتك.')
            )
          )
        ),

        // TAB 4: LEAVES
        currentTab === 'leaves' && e('div', { className: 'space-y-4 w-full no-print' },
          e('div', { className: 'flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm w-full' },
            e('div', null,
              e('h2', { className: 'text-base font-extrabold text-slate-900' }, 'سجل الإجازات والتعويضات وساعات التغطية'),
              e('p', { className: 'text-xs text-slate-500' }, 'توثيق إجازات الموظفين والزملاء البدلاء الذين يقومون بالتعويض')
            ),
            e('button', {
              onClick: () => setLeaveModal({
                open: true,
                data: {
                  employeeId: employees[0]?.id || '',
                  date: `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`,
                  reason: 'إجازة اعتيادية',
                  substituteEmployeeId: '',
                  hoursCovered: 8,
                  note: ''
                }
              }),
              className: 'px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow transition'
            },
              e(Icon, { name: 'plus', className: 'text-white' }),
              e('span', null, 'تسجيل إجازة وتغطية جديدة')
            )
          ),
          e('div', { className: 'bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden w-full' },
            e('table', { className: 'w-full text-right text-xs' },
              e('thead', { className: 'bg-slate-50 border-b border-slate-200 text-slate-700 font-bold' },
                e('tr', null,
                  e('th', { className: 'p-3.5' }, 'تاريخ الإجازة'),
                  e('th', { className: 'p-3.5' }, 'الموظف المجاز'),
                  e('th', { className: 'p-3.5' }, 'نوع وسبب الإجازة'),
                  e('th', { className: 'p-3.5' }, 'الزميل البديل (المعوض)'),
                  e('th', { className: 'p-3.5' }, 'ساعات التغطية'),
                  e('th', { className: 'p-3.5' }, 'ملاحظات'),
                  e('th', { className: 'p-3.5 text-center' }, 'إجراءات')
                )
              ),
              e('tbody', { className: 'divide-y divide-slate-100' },
                leaves.map(lv => e('tr', { key: lv.id, className: 'hover:bg-slate-50' },
                  e('td', { className: 'p-3.5 font-bold font-mono text-slate-800' }, lv.date),
                  e('td', { className: 'p-3.5' },
                    e('div', { className: 'flex items-center gap-2' },
                      e('span', { className: 'w-2.5 h-2.5 rounded-full', style: { backgroundColor: getEmployeeById(lv.employeeId).color } }),
                      e('span', { className: 'font-bold text-slate-900' }, getEmployeeById(lv.employeeId).name)
                    )
                  ),
                  e('td', { className: 'p-3.5' },
                    e('span', { className: 'px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold' }, lv.reason)
                  ),
                  e('td', { className: 'p-3.5' },
                    lv.substituteEmployeeId ? e('div', { className: 'flex items-center gap-1.5 font-bold text-emerald-800 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200 w-fit' },
                      e(Icon, { name: 'user-check', className: 'text-emerald-600' }),
                      e('span', null, getEmployeeById(lv.substituteEmployeeId).name)
                    ) : e('span', { className: 'text-slate-400 italic' }, 'بدون بديل')
                  ),
                  e('td', { className: 'p-3.5 font-black text-slate-800' }, `${lv.hoursCovered || 8} ساعات`),
                  e('td', { className: 'p-3.5 text-slate-500' }, lv.note || '-'),
                  e('td', { className: 'p-3.5 text-center' },
                    e('div', { className: 'flex items-center justify-center gap-1' },
                      e('button', { onClick: () => setLeaveModal({ open: true, data: lv }), className: 'p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600' },
                        e(Icon, { name: 'pen', className: 'text-slate-600' })
                      ),
                      e('button', { onClick: () => handleDeleteLeave(lv.id), className: 'p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600' },
                        e(Icon, { name: 'trash', className: 'text-rose-600' })
                      )
                    )
                  )
                ))
              )
            ),
            leaves.length === 0 && e('div', { className: 'p-8 text-center text-slate-400' },
              e('p', { className: 'font-bold text-sm' }, 'لا توجد إجازات مسجلة حتى الآن')
            )
          )
        ),

        // TAB 5: STATS
        currentTab === 'stats' && e('div', { className: 'space-y-4 w-full no-print' },
          e('div', { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full' },
            e('div', { className: 'bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4' },
              e('div', { className: 'w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl' },
                e(Icon, { name: 'clock', className: 'text-emerald-700', size: 24 })
              ),
              e('div', null,
                e('p', { className: 'text-xs text-slate-500 font-bold' }, 'إجمالي الساعات المجدولة'),
                e('h3', { className: 'text-2xl font-black text-slate-900' }, `${monthlyTotals.totalAssignedHours} س`)
              )
            ),
            e('div', { className: 'bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4' },
              e('div', { className: 'w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center text-2xl' },
                e(Icon, { name: 'chart', className: 'text-sky-700', size: 24 })
              ),
              e('div', null,
                e('p', { className: 'text-xs text-slate-500 font-bold' }, 'الساعات المستهدفة للكادر'),
                e('h3', { className: 'text-2xl font-black text-slate-900' }, `${monthlyTotals.totalTargetHours} س`)
              )
            ),
            e('div', { className: 'bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4' },
              e('div', { className: 'w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-2xl' },
                e(Icon, { name: 'handshake', className: 'text-amber-700', size: 24 })
              ),
              e('div', null,
                e('p', { className: 'text-xs text-slate-500 font-bold' }, 'ساعات التعويض والبدائل'),
                e('h3', { className: 'text-2xl font-black text-amber-600' }, `${monthlyTotals.totalCompHours} س`)
              )
            ),
            e('div', { className: 'bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4' },
              e('div', { className: 'w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center text-2xl' },
                e(Icon, { name: 'plane', className: 'text-rose-700', size: 24 })
              ),
              e('div', null,
                e('p', { className: 'text-xs text-slate-500 font-bold' }, 'أيام الإجازات المسجلة'),
                e('h3', { className: 'text-2xl font-black text-rose-600' }, `${monthlyTotals.totalLeaves} يوم`)
              )
            )
          ),
          e('div', { className: 'bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden w-full' },
            e('div', { className: 'p-4 border-b border-slate-200 bg-slate-50' },
              e('h3', { className: 'font-extrabold text-sm text-slate-800' }, `تفاصيل رصيد الساعات لكل موظف لشهر ${ARABIC_MONTHS[selectedMonth - 1]} ${selectedYear}`)
            ),
            e('table', { className: 'w-full text-right text-xs' },
              e('thead', { className: 'bg-slate-100 text-slate-700 font-bold' },
                e('tr', null,
                  e('th', { className: 'p-3.5' }, 'الموظف'),
                  e('th', { className: 'p-3.5' }, 'المسمى الوظيفي'),
                  e('th', { className: 'p-3.5' }, 'عدد الورديات'),
                  e('th', { className: 'p-3.5' }, 'الساعات الفعلية'),
                  e('th', { className: 'p-3.5' }, 'الساعات المستهدفة'),
                  e('th', { className: 'p-3.5' }, 'ساعات التعويض'),
                  e('th', { className: 'p-3.5' }, 'أيام الإجازات'),
                  e('th', { className: 'p-3.5 text-center' }, 'الفارق / الرصيد')
                )
              ),
              e('tbody', { className: 'divide-y divide-slate-100 font-medium' },
                filteredEmployees.map(emp => {
                  const stats = getEmployeeStats(emp.id);
                  return e('tr', { key: emp.id, className: 'hover:bg-slate-50' },
                    e('td', { className: 'p-3.5' },
                      e('div', { className: 'flex items-center gap-2' },
                        e('span', { className: 'w-3 h-3 rounded-full', style: { backgroundColor: emp.color } }),
                        e('span', { className: 'font-black text-slate-900' }, emp.name)
                      )
                    ),
                    e('td', { className: 'p-3.5 text-slate-600' }, emp.role),
                    e('td', { className: 'p-3.5 font-bold' }, stats.totalShifts),
                    e('td', { className: 'p-3.5 font-extrabold text-emerald-700' }, `${stats.actualHours} س`),
                    e('td', { className: 'p-3.5 text-slate-600' }, `${stats.targetHours} س`),
                    e('td', { className: 'p-3.5 text-amber-600 font-bold' }, `${stats.compensationHours} س`),
                    e('td', { className: 'p-3.5 text-rose-600 font-bold' }, stats.leaveDaysCount),
                    e('td', { className: `p-3.5 text-center font-black text-sm ${stats.balanceClass}` },
                      stats.balance >= 0 ? `+${stats.balance} س` : `${stats.balance} س`
                    )
                  );
                })
              )
            )
          )
        ),

        // TAB 6: NEW CLEAN, HIGH-CONTRAST, SIMPLIFIED PDF EXPORT & DIRECT A4 PRINT
        currentTab === 'pdf' && e('div', { className: 'space-y-6 w-full' },
          e('div', { className: 'bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4 w-full no-print' },
            e('div', { className: 'flex items-center gap-4 flex-wrap' },
              e('div', null,
                e('h2', { className: 'text-base font-extrabold text-slate-900' }, 'تصدير وطباعة جداول الدوام الفردية (PDF / A4)'),
                e('p', { className: 'text-xs text-slate-500' }, 'نموذج مطابق لمعاينة A4 ومضبوط للطباعة بدون صفحات فارغة')
              ),
              e('div', { className: 'flex items-center gap-2 bg-slate-100 px-3 py-2 rounded-xl border border-slate-200' },
                e('span', { className: 'text-xs font-bold text-slate-600' }, 'الموظف:'),
                e('select', {
                  value: pdfSelectedEmployeeId,
                  onChange: ev => setPdfSelectedEmployeeId(ev.target.value),
                  className: 'bg-transparent font-bold text-slate-800 text-xs outline-none cursor-pointer'
                },
                  e('option', { value: 'all' }, `كافة الموظفين (${filteredEmployees.length} صفحات فردية)`),
                  filteredEmployees.map(emp => e('option', { key: emp.id, value: emp.id }, `${emp.name} (${emp.role})`))
                )
              )
            ),
            e('div', { className: 'flex items-center gap-3' },
              e('button', {
                onClick: handleDownloadPDF,
                className: 'px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-lg transition'
              },
                e(Icon, { name: 'download', className: 'text-white' }),
                e('span', null, pdfSelectedEmployeeId === 'all' ? 'تنزيل PDF لجميع الموظفين' : 'تنزيل PDF للموظف المحدد')
              ),
              e('button', {
                onClick: handleDirectPrint,
                className: 'px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow transition'
              },
                e(Icon, { name: 'print', className: 'text-white' }),
                e('span', null, 'طباعة مباشرة A4')
              )
            )
          ),

          // Container holding individual employee single-page sheets
          e('div', { className: 'bg-slate-200 dark:bg-slate-900 p-2 sm:p-6 rounded-2xl overflow-x-auto flex flex-col items-center gap-6 shadow-inner w-full' },
            e('div', { id: 'pdf-report-container', className: 'w-full max-w-[840px] space-y-6' },
              pdfTargetEmployees.map(emp => {
                const stats = getEmployeeStats(emp.id);

                // Helper to render half-month table
                const renderCleanTable = (daysList) => {
                  return e('table', { className: 'clean-pdf-table' },
                    e('thead', null,
                      e('tr', null,
                        e('th', { style: { width: '45px' } }, 'اليوم'),
                        e('th', { style: { width: '30px' } }, 'التاريخ'),
                        e('th', null, 'مواعيد العمل (من - إلى)'),
                        e('th', { style: { width: '38px' } }, 'الساعات')
                      )
                    ),
                    e('tbody', null,
                      daysList.map(day => {
                        const cellShifts = getShiftsForCell(emp.id, day.dateStr);
                        const cellLeave = getLeaveForCell(emp.id, day.dateStr);
                        const dayHours = cellShifts.reduce((sum, s) => sum + (Number(s.hours) || 0), 0);

                        return e('tr', { key: day.dayNumber, className: day.isFriday ? 'friday-row font-bold' : '' },
                          e('td', { className: 'text-center font-bold text-slate-900 text-[11px]' }, day.dayShort),
                          e('td', { className: 'text-center font-mono font-bold text-slate-800 text-[11px]' }, day.dayNumber),
                          e('td', null,
                            cellShifts.length > 0 ? (
                              cellShifts.length === 1 ? (
                                e('div', { className: 'flex items-center justify-between font-bold text-slate-900 text-[11px]' },
                                  e('span', null, cellShifts[0].shiftName),
                                  e('span', { className: 'font-mono font-black text-slate-950 text-[12px]' }, `${cellShifts[0].start} - ${cellShifts[0].end}`)
                                )
                              ) : (
                                e('div', { className: 'space-y-0.5 text-[10px]' },
                                  cellShifts.map((s, idx) => e('div', { key: s.id, className: 'flex items-center justify-between font-bold text-slate-900' },
                                    e('span', null, `فترة ${idx + 1}: ${s.shiftName}`),
                                    e('span', { className: 'font-mono font-black text-slate-950' }, `${s.start} - ${s.end} (${s.hours}س)`)
                                  ))
                                )
                              )
                            ) : cellLeave ? e('span', { className: 'text-rose-700 font-extrabold text-[11px]' }, `إجازة (${cellLeave.reason})`) : e('span', { className: 'text-slate-400 font-medium' }, 'عطلة')
                          ),
                          e('td', { className: 'text-center font-black text-slate-950 text-xs' }, dayHours > 0 ? `${dayHours}س` : '—')
                        );
                      })
                    )
                  );
                };

                return e('div', {
                  key: emp.id,
                  className: 'clean-pdf-page'
                },
                  
                  // TOP PROMINENT PHARMACY HEADER (BIG, BOLD & CRYSTAL CLEAR)
                  e('div', { className: 'text-center border-b-2 border-slate-900 pb-2.5 mb-2.5' },
                    e('h1', { className: 'text-2xl sm:text-3xl font-black text-slate-950 tracking-wide mb-1 leading-tight' },
                      pharmacyInfo.name || 'اسم الصيدلية'
                    ),
                    e('p', { className: 'text-xs font-bold text-slate-800' },
                      `${pharmacyInfo.branch || 'الفرع الرئيسي'} ${pharmacyInfo.phone ? ' • هاتف: ' + pharmacyInfo.phone : ''}`
                    ),
                    e('div', { className: 'mt-1 inline-block bg-slate-900 text-white font-extrabold text-xs px-4 py-0.5 rounded-full' },
                      `جدول دوام شهر: ${ARABIC_MONTHS[selectedMonth - 1]} لسنة ${selectedYear}`
                    )
                  ),

                  // EMPLOYEE INFORMATION BANNER (CLEAR & BOLD)
                  e('div', { className: 'bg-slate-100 border-2 border-slate-900 p-2.5 rounded-lg mb-2.5 flex items-center justify-between text-xs' },
                    e('div', { className: 'flex items-center gap-2' },
                      e('span', { className: 'text-slate-600 font-bold' }, 'اسم الموظف:'),
                      e('span', { className: 'text-base font-black text-slate-950' }, emp.name),
                      e('span', { className: 'text-slate-500 font-bold' }, `(${emp.role})`)
                    ),
                    e('div', { className: 'flex items-center gap-4 text-xs font-bold text-slate-800' },
                      e('div', null,
                        e('span', { className: 'text-slate-500' }, 'الساعات المطلوبة: '),
                        e('span', { className: 'font-black text-slate-950' }, `${emp.targetHours} ساعة`)
                      ),
                      e('div', null,
                        e('span', { className: 'text-slate-500' }, 'إجمالي الساعات: '),
                        e('span', { className: 'font-black text-emerald-800 text-sm' }, `${stats.actualHours} ساعة`)
                      )
                    )
                  ),

                  // 2-COLUMN SIDE-BY-SIDE MONTHLY SCHEDULE (1-PAGE A4)
                  e('div', { className: 'grid grid-cols-2 gap-3 mb-2.5' },
                    e('div', null,
                      e('div', { className: 'text-center font-black text-xs bg-slate-800 text-white py-1 rounded-t border border-slate-800' },
                        'الأيام ( 1 إلى 16 )'
                      ),
                      renderCleanTable(splitDays.col1)
                    ),
                    e('div', null,
                      e('div', { className: 'text-center font-black text-xs bg-slate-800 text-white py-1 rounded-t border border-slate-800' },
                        `الأيام ( 17 إلى ${daysInMonth.length} )`
                      ),
                      renderCleanTable(splitDays.col2)
                    )
                  ),

                  // BOTTOM SIGNATURES (CLEAN & DIRECT)
                  e('div', { className: 'border-t-2 border-slate-900 pt-2 mt-2 flex items-center justify-between text-xs font-bold text-slate-800' },
                    e('div', null,
                      e('span', { className: 'text-slate-600' }, 'توقيع واستلام الموظف: '),
                      e('span', { className: 'text-slate-400 font-mono' }, '....................................')
                    ),
                    e('div', null,
                      e('span', { className: 'text-slate-900 font-black' }, `اعتماد الإدارة (${pharmacyInfo.managerName}): `),
                      e('span', { className: 'text-slate-400 font-mono' }, '...................... ✍️')
                    )
                  )
                );
              })
            )
          )
        ),

        // TAB 7: SETTINGS
        currentTab === 'settings' && e('div', { className: 'space-y-6 w-full no-print' },
          e('div', { className: 'bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 w-full' },
            e('h2', { className: 'text-base font-extrabold text-slate-900 flex items-center gap-2' },
              e(Icon, { name: 'medical', className: 'text-emerald-600' }),
              e('span', null, 'بيانات ومعلومات الصيدلية (للترويسة والتقارير)')
            ),
            e('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-4' },
              e('div', null,
                e('label', { className: 'block text-xs font-bold text-slate-700 mb-1' }, 'اسم الصيدلية (يظهر بوضوح في أعلى الـ PDF)'),
                e('input', {
                  type: 'text',
                  value: pharmacyInfo.name,
                  onChange: ev => setPharmacyInfo({ ...pharmacyInfo, name: ev.target.value }),
                  className: 'w-full px-3 py-2 border rounded-xl text-xs font-bold outline-none focus:border-emerald-500'
                })
              ),
              e('div', null,
                e('label', { className: 'block text-xs font-bold text-slate-700 mb-1' }, 'الفرع أو العنوان'),
                e('input', {
                  type: 'text',
                  value: pharmacyInfo.branch,
                  onChange: ev => setPharmacyInfo({ ...pharmacyInfo, branch: ev.target.value }),
                  className: 'w-full px-3 py-2 border rounded-xl text-xs font-bold outline-none focus:border-emerald-500'
                })
              ),
              e('div', null,
                e('label', { className: 'block text-xs font-bold text-slate-700 mb-1' }, 'اسم الصيدلي المدير المسؤول'),
                e('input', {
                  type: 'text',
                  value: pharmacyInfo.managerName,
                  onChange: ev => setPharmacyInfo({ ...pharmacyInfo, managerName: ev.target.value }),
                  className: 'w-full px-3 py-2 border rounded-xl text-xs font-bold outline-none focus:border-emerald-500'
                })
              ),
              e('div', null,
                e('label', { className: 'block text-xs font-bold text-slate-700 mb-1' }, 'رقم الهاتف / التواصل'),
                e('input', {
                  type: 'text',
                  value: pharmacyInfo.phone,
                  onChange: ev => setPharmacyInfo({ ...pharmacyInfo, phone: ev.target.value }),
                  className: 'w-full px-3 py-2 border rounded-xl text-xs font-bold outline-none focus:border-emerald-500'
                })
              ),
              e('div', { className: 'md:col-span-2' },
                e('label', { className: 'block text-xs font-bold text-slate-700 mb-1' }, 'ساعات عمل الصيدلية اليومية'),
                e('input', {
                  type: 'text',
                  value: pharmacyInfo.operatingHours,
                  onChange: ev => setPharmacyInfo({ ...pharmacyInfo, operatingHours: ev.target.value }),
                  className: 'w-full px-3 py-2 border rounded-xl text-xs font-bold outline-none focus:border-emerald-500'
                })
              ),
              e('div', { className: 'md:col-span-2' },
                e('label', { className: 'block text-xs font-bold text-slate-700 mb-1' }, 'ملاحظات تظهر أسفل تقارير الـ PDF'),
                e('textarea', {
                  rows: 2,
                  value: pharmacyInfo.notes,
                  onChange: ev => setPharmacyInfo({ ...pharmacyInfo, notes: ev.target.value }),
                  className: 'w-full px-3 py-2 border rounded-xl text-xs font-bold outline-none focus:border-emerald-500'
                })
              )
            ),
            e('div', { className: 'flex justify-end pt-2' },
              e('button', {
                onClick: () => showToast("تم حفظ بيانات الصيدلية"),
                className: 'px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition'
              }, 'حفظ التعديلات')
            )
          ),
          e('div', { className: 'bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 w-full' },
            e('div', { className: 'flex items-center justify-between' },
              e('h2', { className: 'text-base font-extrabold text-slate-900 flex items-center gap-2' },
                e(Icon, { name: 'clock', className: 'text-emerald-600' }),
                e('span', null, 'قوالب وفترات الورديات الافتراضية')
              ),
              e('button', {
                onClick: () => setPresetModal({ open: true, data: { name: '', start: '08:00', end: '16:00', hours: 8, color: '#10b981', code: '' } }),
                className: 'px-3.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold hover:bg-emerald-100 transition'
              }, '+ إضافة قالب جديد')
            ),
            e('div', { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3' },
              shiftPresets.map(p => e('div', {
                key: p.id,
                className: 'p-3.5 rounded-xl border border-slate-200 flex items-center justify-between bg-slate-50'
              },
                e('div', { className: 'flex items-center gap-2.5' },
                  e('span', { className: 'w-4 h-4 rounded-full', style: { backgroundColor: p.color } }),
                  e('div', null,
                    e('h4', { className: 'font-extrabold text-xs text-slate-900' }, p.name),
                    e('p', { className: 'text-xs text-slate-500' }, `${p.start} - ${p.end} (${p.hours} ساعات)`)
                  )
                ),
                e('div', { className: 'flex items-center gap-1' },
                  e('button', { onClick: () => setPresetModal({ open: true, data: p }), className: 'p-1 rounded bg-white hover:bg-slate-200 text-slate-600 text-xs' },
                    e(Icon, { name: 'pen', className: 'text-slate-600' })
                  ),
                  e('button', { onClick: () => handleDeletePreset(p.id), className: 'p-1 rounded bg-white hover:bg-rose-100 text-rose-600 text-xs' },
                    e(Icon, { name: 'trash', className: 'text-rose-600' })
                  )
                )
              ))
            )
          ),
          e('div', { className: 'bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 w-full' },
            e('h2', { className: 'text-base font-extrabold text-slate-900 flex items-center gap-2' },
              e(Icon, { name: 'database', className: 'text-emerald-600' }),
              e('span', null, 'إدارة البيانات والنسخ الاحتياطي')
            ),
            e('p', { className: 'text-xs text-slate-500' }, 'يتم حفظ جميع البيانات تلقائياً في متصفحك. يمكنك تنزيل نسخة احتياطية بصيغة JSON أو استيرادها، أو مسح البيانات للبدء من جديد.'),
            e('div', { className: 'flex flex-wrap items-center gap-3 pt-2' },
              e('button', {
                onClick: handleExportJSON,
                className: 'px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition shadow'
              },
                e(Icon, { name: 'export', className: 'text-white' }),
                e('span', null, 'تصدير نسخة احتياطية (JSON)')
              ),
              e('label', {
                className: 'px-4 py-2.5 bg-sky-700 hover:bg-sky-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer shadow'
              },
                e(Icon, { name: 'import', className: 'text-white' }),
                e('span', null, 'استيراد نسخة احتياطية'),
                e('input', { type: 'file', accept: '.json', onChange: handleImportJSON, className: 'hidden' })
              ),
              
              // WIPE ALL DATA TO START FRESH (REQUESTED REPLACEMENT)
              e('button', {
                onClick: handleWipeAllData,
                className: 'px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition shadow-md'
              },
                e(Icon, { name: 'trash', className: 'text-white' }),
                e('span', null, 'مسح البيانات بالكامل للبدء من جديد (تصفير شامل)')
              )
            )
          )
        )
      ),

      // FULL-WIDTH FOOTER (hidden in print)
      e('footer', { className: 'bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500 no-print w-full mt-auto' },
        e('div', { className: 'w-full px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2' },
          e('span', null, 'نظام إدارة دوام الصيدلية والورديات الشهرية © 2026'),
          e('span', { className: 'text-emerald-700 font-bold' }, 'PharmaShift • كشف الدوام المدمج A4')
        )
      ),

      // DAY MULTIPLE SHIFTS MODAL DIALOG
      dayModal.open && e(DayShiftsModalDialog, {
        employeeId: dayModal.employeeId || employees[0]?.id,
        dateStr: dayModal.dateStr,
        dayName: dayModal.dayName,
        weekDays: dayModal.weekDays && dayModal.weekDays.length > 0 ? dayModal.weekDays : daysInMonth,
        employees: employees,
        shiftPresets: shiftPresets,
        allShifts: shifts,
        getShiftsForCell: getShiftsForCell,
        getLeaveForCell: getLeaveForCell,
        onClose: () => setDayModal({ open: false, employeeId: null, dateStr: null, dayName: null, weekDays: [] }),
        onSaveShift: handleSaveShift,
        onDeleteShift: handleDeleteShift,
        onSaveLeave: handleSaveLeave,
        onDeleteLeave: handleDeleteLeave
      }),

      employeeModal.open && e(EmployeeModalDialog, {
        data: employeeModal.data,
        onClose: () => setEmployeeModal({ open: false, data: null }),
        onSave: handleSaveEmployee
      }),

      leaveModal.open && e(LeaveModalDialog, {
        data: leaveModal.data,
        employees: employees,
        onClose: () => setLeaveModal({ open: false, data: null }),
        onSave: handleSaveLeave
      }),

      presetModal.open && e(PresetModalDialog, {
        data: presetModal.data,
        onClose: () => setPresetModal({ open: false, data: null }),
        onSave: handleSavePreset
      }),

      batchModal.open && e(BatchModalDialog, {
        employees: employees,
        shiftPresets: shiftPresets,
        daysInMonthCount: daysInMonth.length,
        onClose: () => setBatchModal({ open: false }),
        onApply: handleBatchAssign
      })
    );
  }

  // ----------------- ENHANCED DAY / MULTI-DAY SHIFTS MODAL DIALOG -----------------

  function DayShiftsModalDialog({ employeeId, dateStr, dayName, weekDays, employees, shiftPresets, allShifts, getShiftsForCell, getLeaveForCell, onClose, onSaveShift, onDeleteShift, onSaveLeave, onDeleteLeave }) {
    // Target Employee
    const [selectedEmpId, setSelectedEmpId] = useState(employeeId || employees[0]?.id || '');
    const [currentDate, setCurrentDate] = useState(dateStr);

    const currentEmp = employees.find(e => e.id === selectedEmpId) || { name: 'الموظف', role: '', color: '#059669' };

    // Multi-day selection in this week/month
    const [selectedDates, setSelectedDates] = useState([dateStr]);
    const [applyToMultiple, setApplyToMultiple] = useState(false);

    const [newShiftPreset, setNewShiftPreset] = useState(shiftPresets[0]?.id || 'morning');
    const [newShiftName, setNewShiftName] = useState(shiftPresets[0]?.name || 'صباحي');
    const [newStart, setNewStart] = useState(shiftPresets[0]?.start || '08:00');
    const [newEnd, setNewEnd] = useState(shiftPresets[0]?.end || '16:00');
    const [isComp, setIsComp] = useState(false);
    const [subFor, setSubFor] = useState('');

    const handlePresetSelect = (pId) => {
      setNewShiftPreset(pId);
      if (pId !== 'custom') {
        const p = shiftPresets.find(item => item.id === pId);
        if (p) {
          setNewShiftName(p.name);
          setNewStart(p.start);
          setNewEnd(p.end);
        }
      }
    };

    const toggleDate = (dStr) => {
      if (selectedDates.includes(dStr)) {
        if (selectedDates.length > 1) {
          setSelectedDates(selectedDates.filter(d => d !== dStr));
        }
      } else {
        setSelectedDates([...selectedDates, dStr]);
      }
    };

    const selectAllWeekDays = () => {
      setSelectedDates(weekDays.map(d => d.dateStr));
    };

    const selectWorkDays = () => {
      setSelectedDates(weekDays.filter(d => !d.isFriday).map(d => d.dateStr));
    };

    // Live Detection: Colleague Overlap Notice on this date & time
    const colleagueOverlaps = useMemo(() => {
      return (allShifts || []).filter(s => 
        s.date === currentDate && 
        s.employeeId !== selectedEmpId && 
        checkTimeOverlap(newStart, newEnd, s.start, s.end)
      );
    }, [allShifts, currentDate, selectedEmpId, newStart, newEnd]);

    // Live Detection: Same Employee Collision on this date & time
    const selfCollision = useMemo(() => {
      return (allShifts || []).find(s => 
        s.date === currentDate && 
        s.employeeId === selectedEmpId && 
        checkTimeOverlap(newStart, newEnd, s.start, s.end)
      );
    }, [allShifts, currentDate, selectedEmpId, newStart, newEnd]);

    const handleAddShift = () => {
      if (!selectedEmpId) return;
      const targetDates = applyToMultiple ? selectedDates : [currentDate];

      onSaveShift({
        employeeId: selectedEmpId,
        date: currentDate,
        presetId: newShiftPreset,
        shiftName: newShiftName,
        start: newStart,
        end: newEnd,
        isCompensation: isComp,
        substitutedFor: subFor
      }, targetDates);

      setIsComp(false);
      setSubFor('');
      if (applyToMultiple) {
        setApplyToMultiple(false);
      }
    };

    // Live shifts for this selected employee on this day
    const dayShifts = getShiftsForCell(selectedEmpId, currentDate);
    const dayLeave = getLeaveForCell(selectedEmpId, currentDate);
    const dayTotalHours = dayShifts.reduce((sum, s) => sum + (Number(s.hours) || 0), 0);

    return e('div', { className: 'fixed inset-0 z-50 overflow-y-auto bg-slate-900 bg-opacity-60 flex items-center justify-center p-4' },
      e('div', { className: 'bg-white dark:bg-slate-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 text-right space-y-5', onClick: ev => ev.stopPropagation() },
        
        // Header
        e('div', { className: 'flex items-center justify-between border-b pb-3 dark:border-slate-700' },
          e('div', { className: 'flex items-center gap-3' },
            e('div', { className: 'w-11 h-11 rounded-2xl flex items-center justify-center text-white font-black text-base shadow', style: { backgroundColor: currentEmp.color } },
              currentEmp.name.charAt(0)
            ),
            e('div', null,
              e('h3', { className: 'text-base font-extrabold text-slate-900 dark:text-white' }, 'إسناد وتعديل الورديات'),
              e('p', { className: 'text-xs text-slate-500 dark:text-slate-400 font-bold' }, `تاريخ اليوم: ${currentDate} (${dayName || 'اليوم'})`)
            )
          ),
          e('button', { onClick: onClose, className: 'text-slate-400 hover:text-slate-600 dark:hover:text-white text-sm' }, e(Icon, { name: 'close' }))
        ),

        // 1. SELECT EMPLOYEE (PROMINENT & EASY)
        e('div', { className: 'bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1.5' },
          e('label', { className: 'block text-xs font-black text-slate-800 dark:text-slate-200' }, '👤 اختيار الموظف المراد إسناد الوردية له:'),
          e('select', {
            value: selectedEmpId,
            onChange: ev => setSelectedEmpId(ev.target.value),
            className: 'w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border-2 border-emerald-500 rounded-xl font-black text-sm text-slate-900 dark:text-white outline-none cursor-pointer shadow-sm'
          },
            employees.map(emp => e('option', { key: emp.id, value: emp.id }, `${emp.name} (${emp.role})`))
          )
        ),

        // Existing Shifts for this Day & Employee
        e('div', { className: 'space-y-2' },
          e('div', { className: 'flex items-center justify-between text-xs' },
            e('span', { className: 'font-extrabold text-slate-700 dark:text-slate-300' }, `الورديات المسندة لـ (${currentEmp.name}) في هذا اليوم (${dayShifts.length}):`),
            e('span', { className: 'font-black text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800' },
              `المجموع: ${dayTotalHours} ساعة`
            )
          ),
          
          dayShifts.length > 0 ? e('div', { className: 'space-y-2' },
            dayShifts.map((sh, idx) => e('div', {
              key: sh.id,
              className: 'p-3 bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-3 text-xs'
            },
              e('div', { className: 'space-y-0.5' },
                e('div', { className: 'flex items-center gap-2' },
                  e('span', { className: 'font-extrabold text-emerald-900 dark:text-emerald-400 text-xs' }, `الوردية ${idx + 1}: ${sh.shiftName}`),
                  e('span', { className: 'font-black text-slate-700 dark:text-slate-200 font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border dark:border-slate-600' }, `${sh.start} إلى ${sh.end}`),
                  e('span', { className: 'text-xs font-bold text-emerald-700 dark:text-emerald-400' }, `(${sh.hours}س)`)
                ),
                sh.isCompensation && e('div', { className: 'text-[11px] text-amber-800 dark:text-amber-300 font-bold flex items-center gap-1' },
                  e(Icon, { name: 'refresh', className: 'text-amber-600' }),
                  e('span', null, `تعويض عن الزميل: ${employees.find(item => item.id === sh.substitutedFor)?.name || 'زميل'}`)
                )
              ),
              e('button', {
                onClick: () => onDeleteShift(sh.id),
                className: 'p-1.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-bold transition flex items-center gap-1'
              },
                e(Icon, { name: 'trash', className: 'text-rose-600' }),
                e('span', null, 'حذف')
              )
            ))
          ) : e('div', { className: 'p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-dashed dark:border-slate-700 text-center text-slate-400 text-xs' },
            `لا توجد أي ورديات مسندة لـ (${currentEmp.name}) في هذا اليوم`
          )
        ),

        // Leave Status
        dayLeave ? e('div', { className: 'p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center justify-between text-xs' },
          e('div', { className: 'flex items-center gap-2 font-bold text-rose-800 dark:text-rose-300' },
            e(Icon, { name: 'plane', className: 'text-rose-600' }),
            e('span', null, `هذا اليوم مسجل كإجازة (${dayLeave.reason})`)
          ),
          e('button', { onClick: () => onDeleteLeave(dayLeave.id), className: 'text-rose-700 dark:text-rose-400 hover:underline text-xs font-bold' }, 'إلغاء الإجازة')
        ) : null,

        // 2. ADD SHIFT DETAILS
        e('div', { className: 'border-t dark:border-slate-700 pt-3 space-y-3' },
          e('h4', { className: 'text-xs font-extrabold text-emerald-950 dark:text-emerald-400 flex items-center gap-1.5' },
            e(Icon, { name: 'plus-circle', className: 'text-emerald-600' }),
            e('span', null, `+ إضافة وردية جديدة لـ (${currentEmp.name})`)
          ),
          e('div', { className: 'grid grid-cols-2 gap-3 text-xs' },
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'قالب الوردية السريع'),
              e('select', {
                value: newShiftPreset,
                onChange: ev => handlePresetSelect(ev.target.value),
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
              },
                shiftPresets.map(p => e('option', { key: p.id, value: p.id }, `${p.name} (${p.start} - ${p.end})`)),
                e('option', { value: 'custom' }, 'مخصص (أوقات يدوية)')
              )
            ),
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'اسم / مسمى الوردية'),
              e('input', {
                type: 'text',
                value: newShiftName,
                onChange: ev => setNewShiftName(ev.target.value),
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
              })
            ),
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'من الساعة (البداية)'),
              e('input', {
                type: 'time',
                value: newStart,
                onChange: ev => setNewStart(ev.target.value),
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold font-mono outline-none dark:border-slate-700'
              })
            ),
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'إلى الساعة (النهاية)'),
              e('input', {
                type: 'time',
                value: newEnd,
                onChange: ev => setNewEnd(ev.target.value),
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold font-mono outline-none dark:border-slate-700'
              })
            )
          ),

          // LIVE CONFLICT WARNING: SAME EMPLOYEE COLLISION
          selfCollision && e('div', { className: 'p-3 bg-rose-50 dark:bg-rose-950/60 rounded-xl border border-rose-300 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 font-bold flex items-center gap-2' },
            e(Icon, { name: 'warning', className: 'text-rose-600 flex-shrink-0' }),
            e('span', null, `⛔ تنبيه تعارض: (${currentEmp.name}) لديه وردية بالفعل في نفس هذا التوقيت (${selfCollision.start} إلى ${selfCollision.end}) في هذا اليوم!`)
          ),

          // LIVE NOTICE: COLLEAGUE OVERLAP
          colleagueOverlaps.length > 0 && e('div', { className: 'p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-300 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200 font-semibold space-y-1' },
            e('div', { className: 'flex items-center gap-1.5 font-bold' },
              e(Icon, { name: 'info', className: 'text-amber-600 flex-shrink-0' }),
              e('span', null, `👥 إشعار تداخل دوام مع زملاء آخرين (${colleagueOverlaps.length}):`)
            ),
            e('div', { className: 'text-[11px] space-y-0.5 pr-5' },
              colleagueOverlaps.map(co => {
                const colleague = employees.find(item => item.id === co.employeeId);
                return e('div', { key: co.id }, `• ${colleague ? colleague.name : 'زميل'}: ${co.shiftName} (${co.start} - ${co.end})`);
              })
            )
          ),

          // 3. MULTI-DAY SELECTION IN THIS WEEK
          e('div', { className: 'p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl border border-indigo-200 dark:border-indigo-800 space-y-2' },
            e('div', { className: 'flex items-center justify-between' },
              e('label', { className: 'flex items-center gap-2 cursor-pointer' },
                e('input', {
                  type: 'checkbox',
                  checked: applyToMultiple,
                  onChange: ev => setApplyToMultiple(ev.target.checked),
                  className: 'w-4 h-4 text-indigo-600 rounded'
                }),
                e('span', { className: 'font-black text-xs text-indigo-900 dark:text-indigo-300' },
                  '🔁 تكرار هذه الوردية على أيام متعددة في هذا الأسبوع'
                )
              ),
              applyToMultiple && e('div', { className: 'flex items-center gap-1.5' },
                e('button', {
                  type: 'button',
                  onClick: selectAllWeekDays,
                  className: 'text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:underline'
                }, 'كل الأسبوع'),
                e('span', { className: 'text-indigo-300' }, '•'),
                e('button', {
                  type: 'button',
                  onClick: selectWorkDays,
                  className: 'text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:underline'
                }, 'أيام العمل')
              )
            ),

            applyToMultiple && e('div', { className: 'grid grid-cols-4 sm:grid-cols-7 gap-1.5 pt-1' },
              weekDays.map(d => {
                const isSelected = selectedDates.includes(d.dateStr);
                return e('button', {
                  type: 'button',
                  key: d.dayNumber,
                  onClick: () => toggleDate(d.dateStr),
                  className: `p-1.5 rounded-xl border text-center transition-all ${
                    isSelected 
                      ? 'bg-indigo-600 text-white font-black border-indigo-700 shadow'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`
                },
                  e('div', { className: 'text-[10px] font-bold' }, d.dayShort),
                  e('div', { className: 'text-xs font-mono font-black' }, d.dayNumber)
                );
              })
            )
          ),

          // Compensation check
          e('div', { className: 'p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-xs space-y-2' },
            e('label', { className: 'flex items-center gap-2 cursor-pointer' },
              e('input', {
                type: 'checkbox',
                checked: isComp,
                onChange: ev => setIsComp(ev.target.checked),
                className: 'w-4 h-4 text-amber-600 rounded'
              }),
              e('span', { className: 'font-bold text-amber-900 dark:text-amber-300' }, 'هذه الوردية بدل / تعويض عن زميل مجاز')
            ),
            isComp && e('div', null,
              e('select', {
                value: subFor,
                onChange: ev => setSubFor(ev.target.value),
                className: 'w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-amber-300 rounded-xl font-bold outline-none text-xs dark:border-amber-700'
              },
                e('option', { value: '' }, '-- اختر الزميل المعوض عنه --'),
                employees.filter(emp => emp.id !== selectedEmpId).map(emp => e('option', { key: emp.id, value: emp.id }, emp.name))
              )
            )
          ),

          e('div', { className: 'flex items-center justify-between pt-1' },
            e('button', {
              onClick: handleAddShift,
              disabled: !!selfCollision,
              className: `px-5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-lg transition ${
                selfCollision 
                  ? 'bg-slate-400 text-slate-200 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`
            },
              e(Icon, { name: 'plus', className: 'text-white' }),
              e('span', null, applyToMultiple ? `إسناد الوردية على (${selectedDates.length}) أيام محددة` : 'إسناد الوردية لهذا اليوم')
            ),
            e('button', { onClick: onClose, className: 'px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold' }, 'إغلاق')
          )
        )
      )
    );
  }

  function EmployeeModalDialog({ data, onClose, onSave }) {
    const [form, setForm] = useState(data || {
      name: '',
      role: 'صيدلي',
      roleType: 'pharmacist',
      targetHours: 192,
      phone: '',
      color: '#059669',
      active: true
    });

    return e('div', { className: 'fixed inset-0 z-50 overflow-y-auto bg-slate-900 bg-opacity-60 flex items-center justify-center p-4' },
      e('div', { className: 'bg-white dark:bg-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 text-right space-y-4', onClick: ev => ev.stopPropagation() },
        e('div', { className: 'flex items-center justify-between border-b pb-3 dark:border-slate-700' },
          e('h3', { className: 'text-base font-extrabold text-slate-900 dark:text-white' }, form.id ? 'تعديل بيانات الموظف' : 'إضافة موظف جديد'),
          e('button', { onClick: onClose, className: 'text-slate-400 hover:text-slate-600 text-sm' }, e(Icon, { name: 'close' }))
        ),
        e('div', { className: 'space-y-3 text-xs' },
          e('div', null,
            e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'الاسم الكامل'),
            e('input', {
              type: 'text',
              value: form.name,
              onChange: ev => setForm({ ...form, name: ev.target.value }),
              placeholder: 'مثلاً: د. أحمد المنشاوي',
              className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
            })
          ),
          e('div', { className: 'grid grid-cols-2 gap-3' },
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'فئة الوظيفة'),
              e('select', {
                value: form.roleType,
                onChange: ev => setForm({ ...form, roleType: ev.target.value }),
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
              },
                e('option', { value: 'pharmacist' }, 'صيدلي'),
                e('option', { value: 'assistant' }, 'مساعد صيدلي / كاشير'),
                e('option', { value: 'worker' }, 'عامل / خدمات')
              )
            ),
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'المسمى الوظيفي'),
              e('input', {
                type: 'text',
                value: form.role,
                onChange: ev => setForm({ ...form, role: ev.target.value }),
                placeholder: 'مثال: صيدلي أول',
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
              })
            )
          ),
          e('div', { className: 'grid grid-cols-2 gap-3' },
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'الساعات الشهرية المستهدفة'),
              e('input', {
                type: 'number',
                value: form.targetHours,
                onChange: ev => setForm({ ...form, targetHours: Number(ev.target.value) }),
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
              })
            ),
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'رقم الهاتف'),
              e('input', {
                type: 'text',
                value: form.phone,
                onChange: ev => setForm({ ...form, phone: ev.target.value }),
                placeholder: '010...',
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
              })
            )
          ),
          e('div', null,
            e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'لون التمييز في الجدول'),
            e('div', { className: 'flex items-center gap-3' },
              e('input', {
                type: 'color',
                value: form.color,
                onChange: ev => setForm({ ...form, color: ev.target.value }),
                className: 'w-10 h-10 rounded-xl cursor-pointer border p-0.5'
              }),
              e('span', { className: 'font-mono text-slate-500' }, form.color)
            )
          )
        ),
        e('div', { className: 'flex items-center justify-end gap-2 pt-3 border-t dark:border-slate-700' },
          e('button', { onClick: onClose, className: 'px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold' }, 'إلغاء'),
          e('button', { onClick: () => onSave(form), className: 'px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold' }, 'حفظ الموظف')
        )
      )
    );
  }

  function LeaveModalDialog({ data, employees, onClose, onSave }) {
    const [form, setForm] = useState(data || {
      employeeId: employees[0]?.id || '',
      date: '',
      reason: 'إجازة اعتيادية',
      substituteEmployeeId: '',
      hoursCovered: 8,
      note: ''
    });

    return e('div', { className: 'fixed inset-0 z-50 overflow-y-auto bg-slate-900 bg-opacity-60 flex items-center justify-center p-4' },
      e('div', { className: 'bg-white dark:bg-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 text-right space-y-4', onClick: ev => ev.stopPropagation() },
        e('div', { className: 'flex items-center justify-between border-b pb-3 dark:border-slate-700' },
          e('h3', { className: 'text-base font-extrabold text-slate-900 dark:text-white' }, form.id ? 'تعديل الإجازة والتعويض' : 'تسجيل إجازة وتعيين بديل معوض'),
          e('button', { onClick: onClose, className: 'text-slate-400 hover:text-slate-600 text-sm' }, e(Icon, { name: 'close' }))
        ),
        e('div', { className: 'space-y-3 text-xs' },
          e('div', null,
            e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'الموظف المجاز'),
            e('select', {
              value: form.employeeId,
              onChange: ev => setForm({ ...form, employeeId: ev.target.value }),
              className: 'w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
            },
              employees.map(emp => e('option', { key: emp.id, value: emp.id }, emp.name))
            )
          ),
          e('div', { className: 'grid grid-cols-2 gap-3' },
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'تاريخ الإجازة'),
              e('input', {
                type: 'date',
                value: form.date,
                onChange: ev => setForm({ ...form, date: ev.target.value }),
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold font-mono outline-none dark:border-slate-700'
              })
            ),
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'نوع وسبب الإجازة'),
              e('select', {
                value: form.reason,
                onChange: ev => setForm({ ...form, reason: ev.target.value }),
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
              },
                e('option', { value: 'إجازة اعتيادية' }, 'إجازة اعتيادية'),
                e('option', { value: 'إجازة مرضية' }, 'إجازة مرضية'),
                e('option', { value: 'ظرف طارئ' }, 'ظرف طارئ'),
                e('option', { value: 'إجازة رسمية / عيد' }, 'إجازة رسمية / عيد'),
                e('option', { value: 'أخرى' }, 'أخرى')
              )
            )
          ),
          e('div', { className: 'p-3.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800 space-y-2' },
            e('label', { className: 'block font-black text-emerald-950 dark:text-emerald-300' }, 'الزميل البديل المعوض (من يغطي الوردية)'),
            e('select', {
              value: form.substituteEmployeeId,
              onChange: ev => setForm({ ...form, substituteEmployeeId: ev.target.value }),
              className: 'w-full px-3 py-2 bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 rounded-xl font-bold outline-none'
            },
              e('option', { value: '' }, '-- بدون زميل بديل --'),
              employees.filter(eItem => eItem.id !== form.employeeId).map(emp => e('option', { key: emp.id, value: emp.id }, emp.name))
            ),
            e('div', { className: 'flex items-center justify-between pt-1' },
              e('span', { className: 'text-slate-600 dark:text-slate-400 font-bold text-xs' }, 'عدد الساعات المحتسبة للتعويض:'),
              e('input', {
                type: 'number',
                value: form.hoursCovered,
                onChange: ev => setForm({ ...form, hoursCovered: Number(ev.target.value) }),
                className: 'w-20 px-2 py-1 bg-white dark:bg-slate-800 border border-emerald-300 rounded-lg text-center font-bold'
              })
            ),
            e('p', { className: 'text-xs text-emerald-800 dark:text-emerald-400 italic' }, '* سيتم إضافة ساعات التعويض لعداد الزميل البديل تلقائياً في الجدول الشهري.')
          ),
          e('div', null,
            e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'ملاحظات إضافية'),
            e('input', {
              type: 'text',
              value: form.note,
              onChange: ev => setForm({ ...form, note: ev.target.value }),
              placeholder: 'مثال: تم التنسيق المسبق',
              className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
            })
          )
        ),
        e('div', { className: 'flex items-center justify-end gap-2 pt-3 border-t dark:border-slate-700' },
          e('button', { onClick: onClose, className: 'px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold' }, 'إلغاء'),
          e('button', { onClick: () => onSave(form), className: 'px-5 py-2 bg-amber-500 hover:bg-amber-400 text-white rounded-xl text-xs font-bold' }, 'تسجيل الإجازة')
        )
      )
    );
  }

  function PresetModalDialog({ data, onClose, onSave }) {
    const [form, setForm] = useState(data || {
      name: '',
      start: '08:00',
      end: '16:00',
      hours: 8,
      color: '#10b981',
      code: ''
    });

    return e('div', { className: 'fixed inset-0 z-50 overflow-y-auto bg-slate-900 bg-opacity-60 flex items-center justify-center p-4' },
      e('div', { className: 'bg-white dark:bg-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 text-right space-y-4', onClick: ev => ev.stopPropagation() },
        e('div', { className: 'flex items-center justify-between border-b pb-3 dark:border-slate-700' },
          e('h3', { className: 'text-base font-extrabold text-slate-900 dark:text-white' }, form.id ? 'تعديل قالب الوردية' : 'إضافة قالب وردية جديد'),
          e('button', { onClick: onClose, className: 'text-slate-400 hover:text-slate-600 text-sm' }, e(Icon, { name: 'close' }))
        ),
        e('div', { className: 'space-y-3 text-xs' },
          e('div', null,
            e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'اسم القالب'),
            e('input', {
              type: 'text',
              value: form.name,
              onChange: ev => setForm({ ...form, name: ev.target.value }),
              placeholder: 'مثلاً: صباحي باكر',
              className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
            })
          ),
          e('div', { className: 'grid grid-cols-2 gap-3' },
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'من الساعة'),
              e('input', {
                type: 'time',
                value: form.start,
                onChange: ev => setForm({ ...form, start: ev.target.value }),
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
              })
            ),
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'إلى الساعة'),
              e('input', {
                type: 'time',
                value: form.end,
                onChange: ev => setForm({ ...form, end: ev.target.value }),
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
              })
            )
          ),
          e('div', null,
            e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'لون القالب'),
            e('div', { className: 'flex items-center gap-3' },
              e('input', {
                type: 'color',
                value: form.color,
                onChange: ev => setForm({ ...form, color: ev.target.value }),
                className: 'w-10 h-10 rounded-xl cursor-pointer border p-0.5'
              }),
              e('span', { className: 'font-mono text-slate-500' }, form.color)
            )
          )
        ),
        e('div', { className: 'flex items-center justify-end gap-2 pt-3 border-t dark:border-slate-700' },
          e('button', { onClick: onClose, className: 'px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold' }, 'إلغاء'),
          e('button', { onClick: () => onSave(form), className: 'px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold' }, 'حفظ القالب')
        )
      )
    );
  }

  function BatchModalDialog({ employees, shiftPresets, daysInMonthCount, onClose, onApply }) {
    const [employeeId, setEmployeeId] = useState(employees[0]?.id || '');
    const [presetId, setPresetId] = useState(shiftPresets[0]?.id || 'morning');
    const [daysOfWeek, setDaysOfWeek] = useState([0, 1, 2, 3, 4]);
    const [startDay, setStartDay] = useState(1);
    const [endDay, setEndDay] = useState(daysInMonthCount || 31);

    const toggleDay = (dayIdx) => {
      if (daysOfWeek.includes(dayIdx)) {
        setDaysOfWeek(daysOfWeek.filter(d => d !== dayIdx));
      } else {
        setDaysOfWeek([...daysOfWeek, dayIdx]);
      }
    };

    return e('div', { className: 'fixed inset-0 z-50 overflow-y-auto bg-slate-900 bg-opacity-60 flex items-center justify-center p-4' },
      e('div', { className: 'bg-white dark:bg-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 text-right space-y-4', onClick: ev => ev.stopPropagation() },
        e('div', { className: 'flex items-center justify-between border-b pb-3 dark:border-slate-700' },
          e('h3', { className: 'text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2' },
            e(Icon, { name: 'sparkles', className: 'text-indigo-600' }),
            e('span', null, 'معالج التوزيع التلقائي للورديات')
          ),
          e('button', { onClick: onClose, className: 'text-slate-400 hover:text-slate-600 text-sm' }, e(Icon, { name: 'close' }))
        ),
        e('div', { className: 'space-y-3 text-xs' },
          e('div', null,
            e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'اختر الموظف'),
            e('select', {
              value: employeeId,
              onChange: ev => setEmployeeId(ev.target.value),
              className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
            },
              employees.map(emp => e('option', { key: emp.id, value: emp.id }, emp.name))
            )
          ),
          e('div', null,
            e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'قالب الوردية المراد تطبيقه'),
            e('select', {
              value: presetId,
              onChange: ev => setPresetId(ev.target.value),
              className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold outline-none dark:border-slate-700'
            },
              shiftPresets.map(p => e('option', { key: p.id, value: p.id }, `${p.name} (${p.start} - ${p.end})`))
            )
          ),
          e('div', null,
            e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-2' }, 'الأيام المراد إسناد الوردية فيها أسبوعياً:'),
            e('div', { className: 'grid grid-cols-4 gap-2' },
              ARABIC_DAYS.map((dayName, dIdx) => e('label', {
                key: dIdx,
                onClick: () => toggleDay(dIdx),
                className: `flex items-center gap-1.5 p-2 rounded-lg border cursor-pointer text-xs ${
                  daysOfWeek.includes(dIdx) ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 font-black text-indigo-900 dark:text-indigo-200' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`
              },
                e('input', { type: 'checkbox', checked: daysOfWeek.includes(dIdx), onChange: () => {}, className: 'rounded text-indigo-600' }),
                e('span', null, dayName)
              ))
            )
          ),
          e('div', { className: 'grid grid-cols-2 gap-3' },
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'من يوم (رقم اليوم)'),
              e('input', {
                type: 'number',
                min: 1,
                max: 31,
                value: startDay,
                onChange: ev => setStartDay(Number(ev.target.value)),
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold text-center dark:border-slate-700'
              })
            ),
            e('div', null,
              e('label', { className: 'block font-bold text-slate-700 dark:text-slate-300 mb-1' }, 'إلى يوم (رقم اليوم)'),
              e('input', {
                type: 'number',
                min: 1,
                max: 31,
                value: endDay,
                onChange: ev => setEndDay(Number(ev.target.value)),
                className: 'w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border rounded-xl font-bold text-center dark:border-slate-700'
              })
            )
          )
        ),
        e('div', { className: 'flex items-center justify-end gap-2 pt-3 border-t dark:border-slate-700' },
          e('button', { onClick: onClose, className: 'px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold' }, 'إلغاء'),
          e('button', { onClick: () => onApply({ employeeId, presetId, daysOfWeek, startDay, endDay }), className: 'px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold' }, 'تطبيق على الجدول')
        )
      )
    );
  }

  // Mount React 18
  const container = document.getElementById('root');
  if (container) {
    const root = ReactDOM.createRoot(container);
    root.render(e(App));
  }
})();
