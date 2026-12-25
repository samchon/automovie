/**
 * Width at which the search for a share or a lead ends, as a share of its whole.
 *
 * Tight enough to stay orders of magnitude below visible motion tolerances while
 * converging in a handful of safeguarded secant steps.
 */
export const FINEST = 1e-8;
