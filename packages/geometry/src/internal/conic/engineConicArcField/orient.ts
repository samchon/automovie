import type { IAutoMovieAlgebra } from "../../../geometry/construction/IAutoMovieAlgebra";
import type { IAutoMovieConicArcField } from "../../../geometry/curve/IAutoMovieConicArcField";

/** Reflect a selected end back to its original quarter chart. */
export function orient<T>(
  ops: IAutoMovieAlgebra<T>,
  geometry: IAutoMovieConicArcField.IGeometry<T>,
  reverse: boolean,
): IAutoMovieConicArcField.IGeometry<T> {
  if (!reverse) return geometry;
  return {
    point: [geometry.point[1], geometry.point[0]],
    tangent: [
      ops.subtract(ops.constant(0), geometry.tangent[1]),
      ops.subtract(ops.constant(0), geometry.tangent[0]),
    ],
  };
}
