/**
 * Milliseconds the inspector page may take to load, and then to show each of
 * its controls, when the caller sets no budget: ten minutes, room for a film
 * that prepares its performance before its first frame. Chosen, not measured.
 *
 * @todo Waits for the same progress events as `PAGE_TIMEOUT_DEFAULT`.
 */
export const REVIEW_PREPARE_MS: number = 600_000;
