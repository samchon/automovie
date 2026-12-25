import type { IRounded } from "./IRounded";

/**
 * How far rounding may move a sum of products whose terms are rounded themselves: each
 * product and each addition by half a unit in the last place of the terms' sizes, and
 * each term by its own error.
 *
 * @reference N. J. Higham, Accuracy and Stability of Numerical Algorithms, 2nd edition,
 *   section 4.2, equation 4.4: |E| <= (n - 1) u sum |x_i| to first order.
 */
export function roundedSum(
  terms: readonly { readonly factor: number; readonly term: IRounded }[],
): number {
  let error: number = 0;
  let size: number = 0;
  for (const { factor, term } of terms) {
    error += Math.abs(factor) * term.error;
    size += Math.abs(factor * term.value);
  }
  return error + terms.length * Number.EPSILON * size;
}
