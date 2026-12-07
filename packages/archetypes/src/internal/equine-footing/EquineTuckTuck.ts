import type { IQuadrupedRidePoseGoal } from "../quadruped-placement/IQuadrupedRidePoseGoal";

/**
 * One limb's prepared tuck.
 */
export type EquineTuckTuck = (
  goal: IQuadrupedRidePoseGoal,
  weight: number,
) => IQuadrupedRidePoseGoal;
