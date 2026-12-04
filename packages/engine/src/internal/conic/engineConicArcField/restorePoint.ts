import type { IAutoMovieAlgebra } from "@automovie/interface";

import type { Basis } from "./Basis";

/*
 * The same final point operations occur after velocity work in evaluate.
 */
export function restorePoint<T>(
  ops: IAutoMovieAlgebra<T>,
  basis: Basis<T>,
): readonly [T, T] {
  return [
    ops.multiply(
      ops.divide(ops.multiply(basis.a, basis.left), basis.denominator),
      basis.gauge,
    ),
    ops.multiply(
      ops.divide(ops.multiply(basis.b, basis.right), basis.denominator),
      basis.gauge,
    ),
  ];
}
