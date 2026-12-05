import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The athlete's path beside the bicycle, sampled once at planning.
 */
export interface IHumanBikeGuidePath {
  /**
   * Action seconds of each sample.
   */
  times: number[];

  /**
   * Root path distance at each sample, metres, nondecreasing.
   */
  distances: number[];

  /**
   * World root path point at each sample, metres.
   */
  points: IAutoMovieVector3[];

  /**
   * Bicycle heading change since the start at each sample, degrees.
   */
  turns: number[];
}
