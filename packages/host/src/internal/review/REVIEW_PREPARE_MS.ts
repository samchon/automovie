/**
 * Milliseconds the inspector page may be silent while it loads, and then before
 * each of its controls appears, when the caller sets no budget: ten minutes,
 * room for a film that prepares its performance before its first frame. Chosen,
 * not measured.
 *
 * @todo Waits for the same events of the compiler as `PAGE_TIMEOUT_DEFAULT`.
 */
export const REVIEW_PREPARE_MS: number = 600_000;
