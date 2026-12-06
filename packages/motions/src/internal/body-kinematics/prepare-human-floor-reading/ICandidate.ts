import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A smooth support point and the downward radius extending beneath it.
 */
export interface ICandidate {
  /**
   * Actual world point on the shape's rigid frame.
   */
  point: IAutoMovieVector3;

  /**
   * Metres below that point; zero for a corner or hull vertex.
   */
  lift: number;
}
