import type { IAutoMovieJointPose } from "@automovie/interface";

import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";

/**
 * The end joint's angles and both their Euler charts.
 */
export interface IFreeEffector {
  /**
   * The reading the end joint's domain chooses.
   */
  pose: IAutoMovieJointPose;

  /**
   * The principal and the alternate chart.
   */
  charts: AutoMovieGeometryMotionKinematics.IHingedChainJointCharts;
}
