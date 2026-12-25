import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Turn a direction and, for a mirror, take its opposite.
 *
 * The opposite of a half turn about an axis is the mirror whose plane is square to it.
 */
export function mapDirection(
  hand: 1 | -1,
  turn: IAutoMovieQuaternion,
  direction: IAutoMovieVector3,
): IAutoMovieVector3 {
  const turned: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    turn,
    direction,
  );
  return hand > 0 ? turned : AutoMovieGeometryVector3.scale(turned, -1);
}
