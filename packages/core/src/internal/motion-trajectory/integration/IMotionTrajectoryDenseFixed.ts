import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

export interface IMotionTrajectoryDenseFixed {
  /**
   * Optional shared empty coefficients for a zero-dimensional vector.
   */
  empty?: number[][];
  /**
   * The admitted pure RHS, used for four paired-extension probes.
   */
  rate: IAutoMovieIntegrateMotionTrajectory.IProps["f"];
  /**
   * Optional caller-owned normalized physical rotation defect.
   */
  defect: IAutoMovieIntegrateMotionTrajectory.IProps["rotationDefect"];
}
