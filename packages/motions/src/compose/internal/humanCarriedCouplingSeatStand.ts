import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCarriedCouplingSeatMean } from "./humanCarriedCouplingSeatMean";

/*
 * Where a second bearer stands so its locks carry their borne regions:
 * turned to the heading its key gives it about the borne body, and moved so
 * its palms lie on those regions in the least squares.
 * Parameter second: The second bearer.
 * Returns: The reader of the rotation and translation that place it upright
 * from the origin facing +Z, from its locks, each with its borne region's world
 * point and its palm's place, and its heading about +Y, degrees.
 */
export function prepareHumanCarriedCouplingSeatStand(): (
  seats: readonly IPlacedSeat[],
  yaw: number,
) => { rotation: IAutoMovieQuaternion; position: IAutoMovieVector3 } {
  const about: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return (
    seats: readonly IPlacedSeat[],
    yaw: number,
  ): { rotation: IAutoMovieQuaternion; position: IAutoMovieVector3 } => {
    const rotation: IAutoMovieQuaternion = about(yaw);
    return {
      rotation,
      position: humanCarriedCouplingSeatMean(
        seats.map(
          (seat: IPlacedSeat): IAutoMovieVector3 =>
            AutoMovieEngineVector3.subtract(
              seat.placed,
              AutoMovieEngineQuaternion.rotateVector(rotation, seat.point),
            ),
        ),
      ),
    };
  };
}

/*
 * A lock of the second bearer: its borne region's world point and its palm's
 * place.
 */
interface IPlacedSeat {
  placed: IAutoMovieVector3;
  point: IAutoMovieVector3;
}
