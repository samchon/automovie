import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A bar part's axis and radius, model space.
 */
export interface IQuadrupedBar {
  /**
   * Its start, the axis end opposite the part's +Y.
   */
  from: IAutoMovieVector3;

  /**
   * Its end, along the part's +Y.
   */
  to: IAutoMovieVector3;

  /**
   * Its radius, metres.
   */
  radius: number;
}
