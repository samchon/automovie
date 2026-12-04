import type { IGoal } from "../../quadruped-placement/QuadrupedRidePose";

/**
 * One limb's prepared tuck.
 */
export type Tuck = (
  goal: IGoal,
  weight: number,
) => IGoal;
