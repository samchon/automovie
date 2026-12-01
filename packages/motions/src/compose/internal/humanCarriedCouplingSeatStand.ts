import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanCarriedCouplingSeatSeat } from "./IHumanCarriedCouplingSeatSeat";
import { humanCarriedCouplingSeatReach } from "./humanCarriedCouplingSeatReach";
import { humanCarriedCouplingSeatMean } from "./humanCarriedCouplingSeatMean";

/*
 * Where a second bearer stands so its locks carry their borne regions:
 * turned to the heading its key gives it about the borne body, and moved so
 * its palms lie on those regions in the least squares.
 * Parameter second: The second bearer.
 * Parameter placed: The borne regions' world points, by lock.
 * Parameter seats: The second bearer's locks.
 * Parameter yaw: Its heading about +Y, degrees.
 * Parameter elbow: The elbow's carrying flexion, degrees.
 * Returns: The rotation and translation that place it upright from the
 * origin facing +Z.
 */
export function humanCarriedCouplingSeatStand(
  second: IAutoMovieMotionHumanBody,
  placed: readonly IAutoMovieVector3[],
  seats: readonly IHumanCarriedCouplingSeatSeat[],
  yaw: number,
  elbow: number,
): { rotation: IAutoMovieQuaternion; position: IAutoMovieVector3 } {
  const rotation: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, yaw);
  return {
    rotation,
    position: humanCarriedCouplingSeatMean(
      seats.map(
        (seat: IHumanCarriedCouplingSeatSeat, k: number): IAutoMovieVector3 =>
          AutoMovieEngineVector3.subtract(
            placed[k]!,
            AutoMovieEngineQuaternion.rotateVector(
              rotation,
              humanCarriedCouplingSeatReach(second, seat.hand, elbow),
            ),
          ),
      ),
    ),
  };
}
