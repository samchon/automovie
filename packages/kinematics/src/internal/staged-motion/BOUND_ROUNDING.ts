/**
 * Part of a number by which its bound is widened. A pass over 150 links rounds by some
 * hundred units in the last place at most, which leaves a factor of about 80.
 */
export const BOUND_ROUNDING: number = 1 / 1099511627776;
