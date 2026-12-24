/**
 * Milliseconds a page may be silent within one call when the caller sets no
 * budget. Chosen, not measured.
 *
 * @todo Waits for the compiler to send an `IAutoMoviePreparationHost.IEvent`
 *   while it prepares, as `human` does. Then this becomes four times the
 *   longest gap measured between two events of a healthy page.
 */
export const PAGE_TIMEOUT_DEFAULT: number = 120_000;
