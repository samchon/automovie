import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareHumanHandAlignment } from "../../hand-kinematics/prepareHumanHandAlignment";
import { LEFT_ROTATION } from "./LEFT_ROTATION";
import { RIGHT_ROTATION } from "./RIGHT_ROTATION";

/**
 * The hand's world rotation from its rest for an anatomical orientation: the
 * fingers met exactly, the palm as closely as a direction across the fingers
 * allows.
 * Parameter side: The hand.
 * Returns: The reader of the rotation at where the fingers point and the palm
 * faces.
 */
export function prepareRotation(
  side: AutoMovieHumanSide,
): (
  orientation: IAutoMovieMotionHumanHand.IOrientation,
) => IAutoMovieQuaternion {
  const align: ReturnType<typeof prepareHumanHandAlignment> =
    side === "left" ? LEFT_ROTATION : RIGHT_ROTATION;
  return (
    orientation: IAutoMovieMotionHumanHand.IOrientation,
  ): IAutoMovieQuaternion =>
    align({ normal: orientation.fingers, forward: orientation.palm });
}
