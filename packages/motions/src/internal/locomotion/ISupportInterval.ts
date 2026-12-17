import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * One support interval's writer between its two keys.
 */
export interface ISupportInterval {
  /**
   * The posture at an interior progress and the material at the action's
   * actual second.
   */
  write: {
    (
      w: number,
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture;
    /** The swept curve already includes its hanging arms. */
    readonly swept?: true;
  };
}
