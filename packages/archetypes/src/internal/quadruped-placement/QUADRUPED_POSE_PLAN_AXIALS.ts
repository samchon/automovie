import { QUADRUPED_SCAPULA_BONES } from "../quadruped-anatomy/QUADRUPED_SCAPULA_BONES";

import type { QuadrupedPosePlanAxial } from "./QuadrupedPosePlanAxial";

/**
 * Every axial bar a pose goal may turn: the body, neck, head and tail bars and
 * both shoulder blades.
 */
export const QUADRUPED_POSE_PLAN_AXIALS: readonly QuadrupedPosePlanAxial[] = [
  "trunk",
  "hindquarters",
  "neck",
  "head",
  "tail",
  QUADRUPED_SCAPULA_BONES.leftFore,
  QUADRUPED_SCAPULA_BONES.rightFore,
];
