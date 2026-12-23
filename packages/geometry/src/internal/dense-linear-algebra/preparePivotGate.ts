import { NESTED_COORDINATE_OPERATIONS } from "../scalar-arithmetic/NESTED_COORDINATE_OPERATIONS";
import { roundingBound } from "../scalar-arithmetic/roundingBound";

/**
 * Prepare to tell the pivots of one elimination, in order, from what rounding
 * leaves of zero.
 *
 * A pivot that the elimination overflowed does not stand either: every quotient
 * by it is zero and would pass for a solution.
 *
 * Elimination takes products of factors and pivot-row entries from an entry, and
 * its error is at most the order of the system times 2^-53 times the sum of
 * their magnitudes. Every product divided by an earlier pivot also carries the
 * relative error of that pivot, which is the larger the more of it cancelled.
 * The bound looks at nothing but what was taken, so scaling a row or a column
 * does not change the answer.
 *
 * The entries of the system came through nested frames, whose operations count
 * with those of the elimination.
 *
 * N. J. Higham, Accuracy and Stability of Numerical Algorithms, SIAM 2002,
 * theorem 9.3 for elimination and theorem 10.3 for Cholesky factors.
 *
 * @param size Order of the system.
 * @returns A test of the next pivot against the sum of the magnitudes of the
 *   products taken from it.
 */
export function preparePivotGate(
  size: number,
): (pivot: number, taken: number) => boolean {
  let carried: number = 1;
  return (pivot: number, taken: number): boolean => {
    const reach: number = Math.abs(pivot);
    const rounding: number = roundingBound(
      size + NESTED_COORDINATE_OPERATIONS,
      taken * carried,
    );
    // An infinite reach is the elimination's own overflow.
    const stands: boolean = reach > rounding && reach < Infinity;
    if (stands) carried = Math.max(carried, taken / reach);
    return stands;
  };
}
