import type { IAutoMovieAlgebra } from "@automovie/interface";

/** Sum logs in order, reusing an already read primal gauge. */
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
