import {
  HUMAN_ARM_OBSTACLE_BONES_TRUNK,
} from "../arm-clearance/obstacles/HUMAN_ARM_OBSTACLE_BONES_TRUNK";

/**
 * The colliders the arm room reads: the trunk, the thighs and both arms.
 */
export const READ: readonly string[] = [
  ...HUMAN_ARM_OBSTACLE_BONES_TRUNK,
  "leftUpperLeg",
  "rightUpperLeg",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
];
