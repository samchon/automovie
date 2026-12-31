import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IClipMotion } from "./IClipMotion";
import { turnAbout } from "./turnAbout";

/**
 * The turn of a joint in its frame at given degrees.
 *
 * @param until How many of its turning coordinates act. Absent, all.
 */
export function turnClipJoint(
  motion: IClipMotion,
  angles: readonly number[],
  until?: number,
): IAutoMovieQuaternion {
  if (motion.ball)
    return AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.add(
        AutoMovieGeometryVector3.scale(motion.turns[0]!.axis, AutoMovieGeometryMath.radians(angles[0]!)),
        AutoMovieGeometryVector3.scale(motion.turns[1]!.axis, AutoMovieGeometryMath.radians(angles[1]!)),
      )),
      turnAbout(motion.turns[2]!.axis, AutoMovieGeometryMath.radians(angles[2]!)),
    );
  return motion.turns.slice(0, until).reduce<IAutoMovieQuaternion>(
    (turn, { axis }, index) =>
      AutoMovieGeometryQuaternion.multiply(turn, turnAbout(axis, AutoMovieGeometryMath.radians(angles[index]!))),
    AutoMovieGeometryQuaternion.identity(),
  );
}
