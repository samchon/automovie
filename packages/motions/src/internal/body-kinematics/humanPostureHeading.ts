import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type {
  HumanPostureHeadingPosture,
} from "./human-posture-heading/HumanPostureHeadingPosture";
import { PITCH } from "./human-posture-heading/PITCH";
import { ROLL } from "./human-posture-heading/ROLL";
import { YAW } from "./human-posture-heading/YAW";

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
