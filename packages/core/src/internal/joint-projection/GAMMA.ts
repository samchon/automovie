/*
 * Four rounded products followed by three additions give gamma(4): Higham,
 * Accuracy and Stability of Numerical Algorithms, section 3.1;
 * https://epubs.siam.org/doi/10.1137/18M1226312 recalls gamma(n).
 */
export const GAMMA: number =
  (4 * (Number.EPSILON / 2)) / (1 - 4 * (Number.EPSILON / 2));
