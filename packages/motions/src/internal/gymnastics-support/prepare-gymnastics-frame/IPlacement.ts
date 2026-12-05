import type { IAutoMovieMotionHumanPosture, IAutoMovieResolvedBones } from "@automovie/interface";

/**
 * The demand in world metres and the optional floor geometry it was read on.
 */
export interface IPlacement {
  /**
   * The raw articulation translated to the requested COM.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The bones in the reference posture with root `y` at zero.
   */
  bones: IAutoMovieResolvedBones;
}
