import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanCarriedCouplingSeatSeat } from "./IHumanCarriedCouplingSeatSeat";
import { prepareHumanCarriedCouplingSeatReach } from "./humanCarriedCouplingSeatReach";
import { humanCarriedCouplingSeatMean } from "./humanCarriedCouplingSeatMean";

/*
 * Where a second bearer stands so its locks carry their borne regions:
 * turned to the heading its key gives it about the borne body, and moved so
 * its palms lie on those regions in the least squares.
 * Parameter second: The second bearer.
 * Returns: The reader of the rotation and translation that place it upright
 * from the origin facing +Z, from its locks, each with its borne region's world
 * point, its heading about +Y, degrees, and the elbow's carrying flexion,
 * degrees.
 */
export function prepareHumanCarriedCouplingSeatStand(
  second: IAutoMovieMotionHumanBody,
): (
  seats: readonly IPlacedSeat[],
  yaw: number,
  elbow: number,
) => { rotation: IAutoMovieQuaternion; position: IAutoMovieVector3 } {
  const reach: ReturnType<typeof prepareHumanCarriedCouplingSeatReach> =
    prepareHumanCarriedCouplingSeatReach(second);
  return (
    seats: readonly IPlacedSeat[],
    yaw: number,
    elbow: number,
  ): { rotation: IAutoMovieQuaternion; position: IAutoMovieVector3 } => {
    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, yaw);
    return {
      rotation,
      position: humanCarriedCouplingSeatMean(
        seats.map(
          (seat: IPlacedSeat): IAutoMovieVector3 =>
            AutoMovieEngineVector3.subtract(
              seat.placed,
              AutoMovieEngineQuaternion.rotateVector(
                rotation,
                (seat.hand === "left" ? reach.left : reach.right)(elbow),
              ),
            ),
        ),
      ),
    };
  };
}

/*
 * A lock of the second bearer with its borne region's world point.
 */
interface IPlacedSeat extends Pick<IHumanCarriedCouplingSeatSeat, "hand"> {
  placed: IAutoMovieVector3;
}
