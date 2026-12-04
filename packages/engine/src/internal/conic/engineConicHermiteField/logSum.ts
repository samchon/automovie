import type { IAutoMovieAlgebra } from "@automovie/interface";

import { sumAtMaximum } from "./sumAtMaximum";

export function logSum<T>(
  ops: IAutoMovieAlgebra<T>,
  values: readonly T[],
): T {
  if (values.length === 0) return ops.constant(-Infinity);
  const largest: number = Math.max(
    ...values.map((value: T): number => ops.value(value)),
  );
  return sumAtMaximum(ops, values, largest);
}
