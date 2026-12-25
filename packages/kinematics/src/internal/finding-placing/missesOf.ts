import type {
  IAutoMovieResolvedRig,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";

/** By how much each coordinate of a rig may miss a bound and still count as there, in its own unit. */
export function missesOf(
  rig: IAutoMovieResolvedRig,
  tolerance: IAutoMovieTolerance,
): Float64Array {
  return Float64Array.from(rig.coordinates, (_, coordinate) =>
    AutoMovieKinematicsCoordinateTolerance.allowance({
      rig,
      coordinate,
      tolerance,
    }),
  );
}
