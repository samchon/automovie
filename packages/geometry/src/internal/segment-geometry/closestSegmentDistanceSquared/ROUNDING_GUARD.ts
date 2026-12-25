/**
 * Relative margin around a squared threshold within which the scaled norm
 * decides. It covers the products and sums of the squared norm and the
 * scaling, sum, square root and rescaling of `hypotBinary64`.
 */
export const ROUNDING_GUARD: number = 32 * Number.EPSILON;
