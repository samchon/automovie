import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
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
    return Q.multiply(
      Q.fromAxisAngleVector(V.add(
        V.scale(motion.turns[0]!.axis, M.radians(angles[0]!)),
        V.scale(motion.turns[1]!.axis, M.radians(angles[1]!)),
      )),
      turnAbout(motion.turns[2]!.axis, M.radians(angles[2]!)),
    );
  return motion.turns.slice(0, until).reduce<IAutoMovieQuaternion>(
    (turn, { axis }, index) =>
      Q.multiply(turn, turnAbout(axis, M.radians(angles[index]!))),
    Q.identity(),
  );
}
