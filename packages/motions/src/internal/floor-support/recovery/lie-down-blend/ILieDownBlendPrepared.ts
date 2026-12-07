import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/*
 * The `blend` of `lieDown.plan`, built from what that plan prepared.
 */

/**
 * What `lieDown.plan` prepared for its `blend`.
 */
export interface ILieDownBlendPrepared {
  /**
   * The `keys` `lieDown.plan` prepared.
   */
  keys: IAutoMovieMotionHumanLieDown.IPose[];
}
