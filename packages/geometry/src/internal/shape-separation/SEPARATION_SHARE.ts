/**
 * Share of the size of two shapes within which the search for their separation
 * answers. Two features that differ by less support them together, so it is the
 * accuracy of an answer and no bound of rounding, which lies six digits below.
 */
export const SEPARATION_SHARE: number = 1e-9;
