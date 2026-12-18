import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * Compose a posture's root heading as world-up yaw, intrinsic left-axis pitch,
 * then intrinsic forward-axis roll.
 *
 * The three axis rotations are Core axis-angle quaternions; the result is
 * normalized after composition.
 */
export function readPostureHeading(
  posture: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">,
): IAutoMovieQuaternion {
  return AutoMovieCoreQuaternion.normalize(
    AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(posture.yaw),
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(posture.pitch),
        AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(posture.roll),
      ),
    ),
  );
}
