import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

/**
 * The endpoint's shoulder frame and the arm placed in it.
 */
export interface IHumanArmTrajectoryEffectorEnd {
  /**
   * This endpoint's shoulder-parent frame.
   */
  frame: IAutoMovieMotionHumanArmGeometry.IFrame;

  /**
   * The trajectory chart's nine coordinates.
   */
  coordinates: readonly number[];
}
