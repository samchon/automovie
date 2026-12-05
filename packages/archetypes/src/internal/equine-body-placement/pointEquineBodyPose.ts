import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * A rigid motion applied to a point.
 * Parameter motion: The motion.
 * Parameter point: The point.
 * Returns: The moved point.
 */
export function pointEquineBodyPose(
  motion: AutoMovieArchetypeFrame.IMotion,
  pointEquineBodyPose: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    AutoMovieEngineQuaternion.rotateVector(motion.rotation, pointEquineBodyPose),
    motion.translation,
  );
}
