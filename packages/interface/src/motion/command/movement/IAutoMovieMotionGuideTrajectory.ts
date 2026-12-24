import type { IAutoMovieMotionGroundSource } from "../../IAutoMovieMotionGroundSource";
import type { IAutoMovieMotionVehicleDrive } from "../../entity/vehicle/IAutoMovieMotionVehicleDrive";
import type { IAutoMovieMotionTrajectory } from "../../trajectory/IAutoMovieMotionTrajectory";
import type { IAutoMovieMotionMovementSurface } from "./IAutoMovieMotionMovementSurface";

/**
 * An authored trajectory with its surface and the driver's acts on it.
 *
 * @todo Waits for the engine to roll bodies on contacts and to couple their
 *   joints. Then bodies, joints, contacts and couplings replace this type.
 */
export interface IAutoMovieMotionGuideTrajectory
  extends Omit<
    IAutoMovieMotionVehicleDrive.IProps<string>,
    "entity" | "vehicle" | "surface" | "trajectory"
  > {
  /** Follow a trajectory. */
  readonly type: "trajectory";
  readonly trajectory:
    | IAutoMovieMotionTrajectory.ITrajectory
    | IAutoMovieMotionTrajectory.ITimed;

  /**
   * The road the tyres stand on, or the moving water a hull floats on. The
   * trajectory's own height when absent.
   */
  readonly surface?: IAutoMovieMotionGroundSource | IAutoMovieMotionMovementSurface;
}
