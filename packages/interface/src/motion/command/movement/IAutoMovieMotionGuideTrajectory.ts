import type { IAutoMovieMotionVehicleDrive } from "../../entity/vehicle/IAutoMovieMotionVehicleDrive";
import type { IAutoMovieMotionGround } from "../../trajectory/IAutoMovieMotionGround";
import type { IAutoMovieMotionMovementSurface } from "./IAutoMovieMotionMovementSurface";

/** An authored trajectory with its surface and the driver's acts on it. */
export interface IAutoMovieMotionGuideTrajectory
  extends Omit<
    IAutoMovieMotionVehicleDrive.IProps<string>,
    "entity" | "vehicle" | "surface"
  > {
  /** Follow a trajectory. */
  readonly type: "trajectory";

  /**
   * The road the tyres stand on, or the moving water a hull floats on. The
   * trajectory's own height when absent.
   */
  readonly surface?: IAutoMovieMotionGround | IAutoMovieMotionMovementSurface;
}
