import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { HUMAN_FOOT_ROTATION_HEADING } from "./HUMAN_FOOT_ROTATION_HEADING";
import { HUMAN_FOOT_ROTATION_PITCH } from "./HUMAN_FOOT_ROTATION_PITCH";
import { HUMAN_FOOT_ROTATION_ROLL } from "./HUMAN_FOOT_ROTATION_ROLL";

/**
 * Construct a foot's heading, roll and toes-up pitch on its canonical axes.
 * Parameter heading: Degrees about world +Y.
 * Parameter pitch: Degrees, positive lifting the toes about the foot's lateral
 * axis.
 * Parameter roll: Degrees about the foot's forward axis; zero when absent.
 * Returns: The same fresh normalized yaw-times-roll-times-negative-pitch
 * quaternion.
 */
export function HumanFootRotation(
  heading: number,
  pitch: number,
  roll: number = 0,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        HUMAN_FOOT_ROTATION_HEADING(heading),
        HUMAN_FOOT_ROTATION_ROLL(roll),
      ),
      HUMAN_FOOT_ROTATION_PITCH(-pitch),
    ),
  );
}
