import {
  HUMAN_ARM_TRAJECTORY_TOLERANCE,
} from "../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";

/** The contact tolerance of a selective set-down grip, metres. */
export const SELECTIVE_SET_DOWN_CONTACT: number = HUMAN_ARM_TRAJECTORY_TOLERANCE /
  1000;
