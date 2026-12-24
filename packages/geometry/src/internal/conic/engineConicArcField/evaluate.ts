
import type { Basis } from "./Basis";
import { norm } from "./norm";
import { pointBasis } from "./pointBasis";
import { restorePoint } from "./restorePoint";
import { velocity } from "./velocity";
import type { IAutoMovieConicArcField } from "../../../geometry/curve/IAutoMovieConicArcField";
import type { IAutoMovieAlgebra } from "../../../geometry/construction/IAutoMovieAlgebra";

/**
 * Read the rational point and unit tangent at a native parameter.
 *
 * Works in any algebra.
 */
export function evaluate<T>(
  ops: IAutoMovieAlgebra<T>,
  a: T,
  b: T,
  w: T,
  t: T,
): IAutoMovieConicArcField.IGeometry<T> {
  const basis: Basis<T> = pointBasis(ops, a, b, w, t);
  const speed: readonly [T, T] = velocity(ops, basis.a, basis.b, w, t);
  const length: T = norm(ops, speed[0], speed[1]);
  return {
    point: restorePoint(ops, basis),
    tangent: [
      ops.divide(ops.subtract(ops.constant(0), speed[0]), length),
      ops.divide(speed[1], length),
    ],
  };
}
