/**
 * Fallback simulation step in seconds used when an effect declares a non-positive step.
 *
 * Derived from the 30 frames-per-second inspection clock (`1 / 30` s) so a faulty step
 * remains playable alongside its finding without collapsing into an arbitrarily fine
 * tolerance-derived sub-millisecond step.
 */
export const DEFAULT_EFFECT_STEP: number = 1 / 30;
