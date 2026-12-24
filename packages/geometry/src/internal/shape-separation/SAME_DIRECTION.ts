/**
 * Cosine from which on two unit directions count as one: 45 millionths of a radian,
 * which rounding stays far below.
 */
export const SAME_DIRECTION: number = 1 - 1e-9;
