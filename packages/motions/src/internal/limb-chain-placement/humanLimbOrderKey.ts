import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

import type { HumanLimbJointOrder as JointOrder } from "./HumanLimbJointOrder";
import { sortHumanLimbJoints as sorted } from "./sortHumanLimbJoints";

/**
 * Materialize every original array component before the complete left-to-right
 * JSON observation.
 */
function key(
  pose: IAutoMoviePose,
  goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
  ordered: JointOrder = sorted,
): string {
  return JSON.stringify([
    pose.root,
    ordered(pose.joints).map(
      (
        joint: IAutoMovieJointPose,
      ): readonly [
        IAutoMovieJointPose["bone"],
        number | null,
        number | null,
        number | null,
      ] => [
        joint.bone,
        joint.flexion ?? null,
        joint.abduction ?? null,
        joint.twist ?? null,
      ],
    ),
    goals.left,
    goals.right,
  ]);
}

export { key as humanLimbOrderKey };
