/**
 * Least squared norm compared directly, away from the underflow edge.
 * Ambiguous comparisons use the old scaled norm.
 */
export const ORDINARY_MIN: number = 2 ** -1000;
