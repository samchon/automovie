import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";

const inverse = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;

/**
 * A reader, by the root's rotation, of `out upper^-1 into`: the rotation a
 * hinged chain's far end must still supply once the root has turned.
 */
export function prepareThroughRoot(
  out: IAutoMovieQuaternion,
  into: IAutoMovieQuaternion,
): (upper: IAutoMovieQuaternion) => IAutoMovieQuaternion {
  return (upper: IAutoMovieQuaternion): IAutoMovieQuaternion =>
    multiply(out, multiply(inverse(upper), into));
}
