
import { pointBasis } from "./pointBasis";
import { restorePoint } from "./restorePoint";
import type { IAutoMovieAlgebra } from "../../../geometry/construction/IAutoMovieAlgebra";

/** Read the Cartesian point without velocity or tangent. */
export function point<T>(
  ops: IAutoMovieAlgebra<T>,
  a: T,
  b: T,
  w: T,
  t: T,
): readonly [T, T] {
  return restorePoint(ops, pointBasis(ops, a, b, w, t));
}
