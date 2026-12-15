import type {
  AutoMovieVector3Tuple,
  IAutoMovieAxisDirection,
} from "@automovie/interface";

import { AutoMovieCoreAxisDirection } from "../../../geometry/primitive/AutoMovieCoreAxisDirection";

/** Project a direction to a unit in a tangent's normal plane, scale-safely. */
export function projectUnitDirection(
  a: AutoMovieVector3Tuple,
  tangent: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const projected: IAutoMovieAxisDirection.IProjection =
    AutoMovieCoreAxisDirection.project(a, tangent);
  return AutoMovieCoreAxisDirection.unit(
    projected.vector,
    projected.normalNorm,
  );
}
