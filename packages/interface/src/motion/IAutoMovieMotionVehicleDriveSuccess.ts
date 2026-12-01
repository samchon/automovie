import type { IAutoMovieMotionEntityPlan } from "./IAutoMovieMotionEntityPlan";

/** A planned ride. */
export interface IAutoMovieMotionVehicleDriveSuccess<
  Link extends string = string,
> {
  /** Marks the planned result, as against a refusal. */
  success: true;

  /** The vehicle's plan. */
  plan: IAutoMovieMotionEntityPlan<Link>;
}
