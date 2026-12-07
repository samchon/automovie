import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A trial's residuals and the lower posture they were read on.
 */
export interface ITrial {
  /**
   * The residual rows.
   */
  rows: number[];

  /**
   * The lower posture.
   */
  legs: IAutoMovieMotionHumanPosture;
}
