import type { IAutoMoviePlacement } from "@automovie/interface";

/**
 * One placed clip, carrying the index of the action that produced it.
 */
export interface IAutoMovieRegionPlacement extends IAutoMoviePlacement {
  /**
   * Index into the action list `compilePerformance` was given.
   */
  action: number;

  /** The compiler owns the keyframes produced by repeat expansion. */
  ownsKeyframes: boolean;
}
