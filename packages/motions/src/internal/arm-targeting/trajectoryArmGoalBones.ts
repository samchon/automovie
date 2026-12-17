import type { AutoMovieHumanSide } from "@automovie/interface";

import type { TrajectoryArmGoalBone } from "./TrajectoryArmGoalBone";

/**
 * The bones of an arm whose angles the trajectory writes, kept after it.
 * Parameter side: The arm.
 * Returns: The upper arm, the forearm and the hand.
 */
export function trajectoryArmGoalBones(
  side: AutoMovieHumanSide,
): readonly TrajectoryArmGoalBone[] {
  return side === "left"
    ? ["leftUpperArm", "leftLowerArm", "leftHand"]
    : ["rightUpperArm", "rightLowerArm", "rightHand"];
}
