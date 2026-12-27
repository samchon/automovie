import type {
  IAutoMovieResolvedRig,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";

/**
 * Way past a stop that counts as none.
 *
 * Playback resolves a millionth of a joint unit. Within that the two sides of a shared knot come to rest together,
 * although each is rounded by itself.
 */
export function stopSlack(
  rig: IAutoMovieResolvedRig,
  coordinate: number,
  tolerance: IAutoMovieTolerance,
): number {
  return Math.min(
    1e-6,
    AutoMovieKinematicsCoordinateTolerance.allowance({
      rig,
      coordinate,
      tolerance,
    }),
  );
}
