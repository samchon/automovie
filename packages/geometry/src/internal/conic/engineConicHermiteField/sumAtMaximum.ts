import type { IAutoMovieAlgebra } from "../../../geometry/construction/IAutoMovieAlgebra";

/**
 * Sum exponentials in log space by shifting every term by the largest primal
 * value (`m + log(sum(exp(x_i - m)))`) to prevent intermediate overflow and
 * catastrophic underflow.
 *
 * @reference [Blanchard, Higham and Higham (2021)](https://doi.org/10.1093/imanum/draa038): max-shifted log-sum-exp evaluation
 */
export function sumAtMaximum<T>(
  ops: IAutoMovieAlgebra<T>,
  values: readonly T[],
  largest: number,
): T {
  const gauge: T = ops.constant(largest);
  let sum: T = ops.constant(0);
  for (const value of values)
    sum = ops.add(sum, ops.exp(ops.subtract(value, gauge)));
  return ops.add(gauge, ops.log(sum));
}
