/**
 * Milliseconds one page call may take when the caller sets no budget. Chosen,
 * not measured.
 *
 * @todo Waits for progress events of every producer in `interface`, and for a
 *   draw session of `render` that restarts its budget at each event. Then this
 *   becomes the longest silence of a healthy page, four times the longest gap
 *   measured between two events, and a total exists only when the user sets one.
 */
export const PAGE_TIMEOUT_DEFAULT: number = 120_000;
