import type { IAutoMovieMotionGroundSource } from "../IAutoMovieMotionGroundSource";
import type { IAutoMovieMotionVehicleDrive } from "../entity/vehicle/IAutoMovieMotionVehicleDrive";
import type { IAutoMovieMotionTrajectory } from "../trajectory/IAutoMovieMotionTrajectory";

/** A placed vehicle's course and optional slip windows. */
export interface IAutoMovieMotionVehicleCourseBinding {
  /** The input category. */
  readonly type: "vehicleCourse";

  /** Name in the binding environment. */
  readonly name: string;

  readonly trajectory:
    | IAutoMovieMotionTrajectory.ITrajectory
    | IAutoMovieMotionTrajectory.ITimed;
  /** Omit for no surface projection. */
  readonly surface?: IAutoMovieMotionGroundSource;
  /** Omit for no authored slips. */
  readonly slips?: readonly IAutoMovieMotionVehicleDrive.ISlip[];
}
