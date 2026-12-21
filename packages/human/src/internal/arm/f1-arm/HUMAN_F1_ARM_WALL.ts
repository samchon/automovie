import { HUMAN_F1_ARM_MATCH } from "./HUMAN_F1_ARM_MATCH";
import { HUMAN_F1_ARM_PATH } from "./HUMAN_F1_ARM_PATH";
import { HUMAN_F1_ARM_SKETCHES } from "./HUMAN_F1_ARM_SKETCHES";
import { buildHumanArmSketches } from "./buildHumanArmSketches";

/** Reference contacts before the buried shoulder extension. */
export const HUMAN_F1_ARM_WALL = buildHumanArmSketches(
  HUMAN_F1_ARM_SKETCHES, HUMAN_F1_ARM_PATH, HUMAN_F1_ARM_MATCH,
);
