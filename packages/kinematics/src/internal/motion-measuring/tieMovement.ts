import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { coordinateValue } from "./coordinateValue";

/**
 * Give the movement of a body to the search for the next change of its ties, coordinate by coordinate.
 *
 * @param number Number of the body.
 * @param end Second at which the interval that is looked at ends. It is read from before.
 */
export function tieMovement(
  motion: IAutoMovieStagedMotion,
  number: number,
  end: number,
): AutoMovieGeometryRigRoomOperations.ITieMovement {
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  return {
    moves: (coordinate) => body.coordinates[coordinate]! >= 0,
    read: (coordinate, second) =>
      coordinateValue(
        motion,
        body,
        coordinate,
        second,
        second < end ? "right" : "left",
      ),
  };
}
