import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A run of consecutive body corners of one part
 * (`IAutoMovieMotionHumanArmGeometry.IFrame.body`) and the sphere about them.
 */
export interface IHumanArmTrajectoryClustersCluster {
  /**
   * The run's first corner's index.
   */
  start: number;

  /**
   * One past the run's last corner's index.
   */
  end: number;

  /**
   * The corners' mean, world metres.
   */
  centre: IAutoMovieVector3;

  /**
   * The farthest corner's distance from the centre, metres.
   */
  radius: number;
}
