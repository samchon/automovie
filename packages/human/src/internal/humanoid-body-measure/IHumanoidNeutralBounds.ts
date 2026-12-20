import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IHumanoidNeutralBounds {
  /**
   * Axis minima, world metres.
   */
  min: IAutoMovieVector3;

  /**
   * Axis maxima, world metres.
   */
  max: IAutoMovieVector3;
}
