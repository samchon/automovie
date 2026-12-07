import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * One stage of the way down.
 */
export interface IStage {
  /**
   * Where the stage starts, seconds.
   */
  start: number;

  /**
   * Its posture trajectory.
   */
  read: (t: number) => IAutoMovieMotionHumanPosture;
}
