import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometryAxisDirection } from "../../../geometry/primitive/AutoMovieGeometryAxisDirection";
import type { IAutoMovieAxisDirection } from "../../../geometry/curve/IAutoMovieAxisDirection";

/** Project a direction to a unit in a tangent's normal plane, scale-safely. */
export function projectUnitDirection(
  a: AutoMovieVector3Tuple,
  tangent: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const projected: IAutoMovieAxisDirection.IProjection =
    AutoMovieGeometryAxisDirection.project(a, tangent);
  return AutoMovieGeometryAxisDirection.unit(
    projected.vector,
    projected.normalNorm,
  );
}
