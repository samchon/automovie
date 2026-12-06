/**
 * Weights of the eight-point Gauss-Legendre rule, paired index by index with
 * `GAUSS_LEGENDRE_8_NODES` (Abramowitz and Stegun, table 25.4).
 *
 * They sum to two, the length of [-1, 1].
 */
export const GAUSS_LEGENDRE_8_WEIGHTS: readonly number[] = Object.freeze([
  0.1012285362903763, 0.2223810344533745, 0.3137066458778873,
  0.362683783378362, 0.362683783378362, 0.3137066458778873,
  0.2223810344533745, 0.1012285362903763,
]);
