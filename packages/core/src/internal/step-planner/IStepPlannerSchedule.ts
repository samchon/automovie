import type { IAutoMovieStepPlanner } from "@automovie/interface";

/** A step planner's prepared schedule. */
export interface IStepPlannerSchedule {
  /** Every scheduled swing and reservation, ordered by lift time. */
  schedule: IAutoMovieStepPlanner.IStep[];

  /** The swing clearance, copied from the input. */
  height: number;

  /** The peak swing pitch, radians. */
  peakPitch: number;

  /** The pattern's limbs, by bone. */
  bones: readonly string[];

  /** Each limb's steps, in the limbs' order. */
  segments: readonly IAutoMovieStepPlanner.IStep[][];

  /** The initial support placements, copied from the input. */
  initial: readonly IAutoMovieStepPlanner.IPlacement[];
}
