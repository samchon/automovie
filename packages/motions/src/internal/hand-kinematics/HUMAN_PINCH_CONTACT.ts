import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";

/**
 * How far a pinch pad may lie off its face, metres: the arm solver's
 * tolerance (`solveHumanPinchSeed`, `solveHumanPinch`).
 */
export const HUMAN_PINCH_CONTACT: number =
  HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
