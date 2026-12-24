import type { IAutoMovieMotionGroundSource } from "../IAutoMovieMotionGroundSource";
import type { IAutoMovieMotionVehicleDrive } from "../entity/vehicle/IAutoMovieMotionVehicleDrive";
import type { IAutoMovieMotionTrajectory } from "../trajectory/IAutoMovieMotionTrajectory";

/**
 * A placed vehicle's course and optional slip windows.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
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
