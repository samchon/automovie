/**
 * Milliseconds a page may be silent within one call when the caller sets no
 * budget. Chosen, not measured. Every event of its preparation starts it again.
 */
export const PAGE_TIMEOUT_DEFAULT: number = 120_000;
