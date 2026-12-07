import type {
  AutoMovieVector3Tuple,
  IAutoMovieAxisDirection,
} from "@automovie/interface";

import { AutoMovieEngineAxisDirection } from "../../../geometry/AutoMovieEngineAxisDirection";

/** Project a direction to a unit in a tangent's normal plane, scale-safely. */
export function projectUnitDirection(
  a: AutoMovieVector3Tuple,
  tangent: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const projected: IAutoMovieAxisDirection.IProjection =
    AutoMovieEngineAxisDirection.project(a, tangent);
  return AutoMovieEngineAxisDirection.unit(
    projected.vector,
    projected.normalNorm,
  );
}
