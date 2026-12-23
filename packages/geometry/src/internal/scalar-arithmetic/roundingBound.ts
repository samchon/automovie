/**
 * Bound the rounding that a chain of operations can leave in a value.
 *
 * Every operation of binary64 arithmetic is off by at most half a unit in the
 * last place, 2^-53 of its result. The bound is therefore the number of
 * operations times 2^-53 times the largest magnitude that entered them, in the
 * unit of the magnitudes, and it shrinks and grows with the thing measured.
 *
 * N. J. Higham, Accuracy and Stability of Numerical Algorithms, SIAM 2002,
 * chapter 3.
 *
 * @param operations Rounded operations between the exact value and this one.
 * @param magnitudes Values that entered the operations, of either sign.
 */
export function roundingBound(
  operations: number,
  ...magnitudes: readonly number[]
): number {
  let largest: number = 0;
  for (const magnitude of magnitudes)
    largest = Math.max(largest, Math.abs(magnitude));
  return ((operations * Number.EPSILON) / 2) * largest;
}
