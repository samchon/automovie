/**
 * Width at which the search for a share or a lead ends, as a share of its whole.
 *
 * Restored to full precision; Illinois secant-bisection reaches `1e-13` in a handful
 * of evaluations without weakening tolerance.
 */
export const FINEST = 1e-13;
