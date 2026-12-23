/**
 * Milliseconds one page call may take when the caller sets no budget. Chosen,
 * not measured.
 *
 * @todo Waits for `AutoMovieRenderDrawSession.open` of `render` to restart its
 *   budget at each `IAutoMoviePreparationHost.IEvent`, and for every producer to
 *   send such events: `human`, and the compiler while it prepares. Then this
 *   becomes the longest silence of a healthy page, four times the longest gap
 *   measured between two events, and a total exists only when the user sets one.
 */
export const PAGE_TIMEOUT_DEFAULT: number = 120_000;
