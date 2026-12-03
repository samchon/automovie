import type { IAutoMovieMotionEntityPlan } from "./IAutoMovieMotionEntityPlan";

/** A posed act (`AutoMovieMotionLegged.pose`). */
export interface IAutoMovieMotionLeggedPosed<Link extends string = string> {
  /** Planned. */
  success: true;

  /** The entity's plan over the keys' seconds. */
  value: IAutoMovieMotionEntityPlan<Link>;
}
