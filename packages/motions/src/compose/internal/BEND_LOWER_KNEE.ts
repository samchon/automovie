import type { BendLowerStrategy } from "./BendLowerStrategy";

/*
 * The knee flexion each strategy lifts at, degrees: a semi-squat's 90 and a
 * squat's 135, the knee angles that tell the lifting postures apart
 * (Washmuth, McAfee and Bickel 2022, Int J Sports Phys Ther 17:104), and a
 * stoop's 30, inside that classification's stoop, knees flexed under 45
 * degrees (the class is bounded, not measured at a value: 30 is provisional
 * within it).
 */
export const BEND_LOWER_KNEE: Readonly<Record<BendLowerStrategy, number>> = {
  stoop: 30,
  semiSquat: 90,
  squat: 135,
};
