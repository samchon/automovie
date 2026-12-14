import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * A rigid motion applied to a point.
 * @param motion The motion.
 * @param point The point.
 * @returns The moved point.
 */
export function pointEquineBodyPose(
  motion: AutoMovieArchetypeFrame.IMotion,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    AutoMovieCoreQuaternion.rotateVector(motion.rotation, point),
    motion.translation,
  );
}
