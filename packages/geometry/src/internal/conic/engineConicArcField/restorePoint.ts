
import type { Basis } from "./Basis";
import type { IAutoMovieAlgebra } from "../../../geometry/construction/IAutoMovieAlgebra";

/** Finish the point from its basis with the operations `evaluate` uses. */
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
