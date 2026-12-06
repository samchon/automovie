import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/*
 * The `rollSide` of `lieDown.plan`, built from what that plan prepared.
 */

/**
 * What `lieDown.plan` prepared for its `rollSide`.
 */
export interface ILieDownRollSidePrepared {
  /**
   * The `position` `lieDown.plan` prepared.
   */
  position: IAutoMovieMotionHumanLieDown.Position;
}
