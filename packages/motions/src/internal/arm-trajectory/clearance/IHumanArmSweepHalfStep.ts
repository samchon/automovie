import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

/**
 * The arm at one frame of an interval.
 */
export interface IHumanArmSweepHalfStep {
  /**
   * The frame's waypoint.
   */
  at: number;

  /**
   * The arm placed there, its collider probes where they are placed.
   */
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced;
}
