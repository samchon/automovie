import type { IAutoMoviePose, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanResolveHumanPosture } from "@automovie/interface";

/** The goals solved. */
export interface ISolved {
  /** The pose, its limbs as their fits wrote them. */
  pose: IAutoMoviePose;

  /** The planted goals. */
  plants: IAutoMovieMotionHumanPosture["limbs"];

  /** Each limb's fit. */
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
}
