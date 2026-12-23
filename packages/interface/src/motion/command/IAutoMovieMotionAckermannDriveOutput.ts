import type { IAutoMovieCompilerLocated } from "../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionEntityPlan } from "../entity/prop/IAutoMovieMotionEntityPlan";
import type { IAutoMovieMotionVehicleDrive } from "../entity/vehicle/IAutoMovieMotionVehicleDrive";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/**
 * The native drive result, including film-time motion and wheel cycles.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionAckermannDriveOutput {
  /** The result category. */
  readonly type: "ackermannDrive";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** The planned ride or the vehicle law's findings. */
  readonly value: IAutoMovieResult<
    IAutoMovieMotionEntityPlan,
    IAutoMovieCompilerLocated<IAutoMovieMotionVehicleDrive.IError>,
    null
  >;
}
