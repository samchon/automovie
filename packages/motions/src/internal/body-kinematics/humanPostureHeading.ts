import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * Compose the existing world-Y yaw, local-X pitch and local-Z roll using three
 * private fixed-axis readers. Angle reads and product grouping remain yaw, then
 * pitch, then roll, followed by the original final normalization.
 */
export function humanPostureHeading(
  posture: Pick<IAutoMovieMotionHumanPosture, HumanPostureHeadingPosture>,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      YAW(posture.yaw),
      AutoMovieEngineQuaternion.multiply(
        PITCH(posture.pitch),
        ROLL(posture.roll),
      ),
    ),
  );
}

/**
 * Private world-up yaw geometry.
 */
const YAW: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

/**
 * Private intrinsic left-axis pitch geometry.
 */
const PITCH: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });

/**
 * Private intrinsic forward-axis roll geometry.
 */
const ROLL: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });

type HumanPostureHeadingPosture = "yaw" | "pitch" | "roll";
