import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/*
 * The `hips` of `lieDown.plan`, built from what that plan prepared.
 */

/**
 * What `lieDown.plan` prepared for its `hips`.
 */
export interface ILieDownHipsPrepared {
  /**
   * The `body` `lieDown.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;
}
