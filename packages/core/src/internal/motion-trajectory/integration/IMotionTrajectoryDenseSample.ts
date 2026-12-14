import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One fresh RHS reading and its exact algebra derivative at a probe.
 */
export interface IMotionTrajectoryDenseSample {
  /**
   * Vector/body rate from the actual RHS.
   */
  rate: IAutoMovieIntegrateMotionTrajectory.IRate;

  /**
   * Exact coordinate derivative of the probe's body rate.
   */
  algebra: IAutoMovieVector3;
}
