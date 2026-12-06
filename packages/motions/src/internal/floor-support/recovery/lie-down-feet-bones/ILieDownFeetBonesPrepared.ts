import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/*
 * The `feetBones` of `lieDown.plan`, built from what that plan prepared.
 */

/**
 * What `lieDown.plan` prepared for its `feetBones`.
 */
export interface ILieDownFeetBonesPrepared {
  /**
   * The `body` `lieDown.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;
}
