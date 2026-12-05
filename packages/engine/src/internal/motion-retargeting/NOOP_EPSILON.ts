/**
 * Target model-unit drift at or below this absolute threshold skips another
 * fit. Binary64 scaling and FK need not commute exactly, so this is a numerical
 * no-op policy rather than a zero-residual or scale-relative error proof.
 */
export const NOOP_EPSILON: number = 1e-9;
