import { HUMAN_ARM_ELBOW_PROBE } from "../../arm-contact/surface/HUMAN_ARM_ELBOW_PROBE";
import { HUMAN_ARM_WRIST_PROBE } from "../../arm-contact/surface/HUMAN_ARM_WRIST_PROBE";

/**
 * The probes whose Cartesian steps the objective sums: the elbow and the
 * wrist.
 */
export const HUMAN_ARM_TRAJECTORY_PATH: readonly number[] = [
  HUMAN_ARM_ELBOW_PROBE,
  HUMAN_ARM_WRIST_PROBE,
];
