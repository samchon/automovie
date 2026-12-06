import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A section's inner and outer skin outlines, port to starboard.
 */
export interface IDinghyRing {
  /**
   * Inner skin points.
   */
  inner: IAutoMovieVector3[];

  /**
   * Outer skin points.
   */
  outer: IAutoMovieVector3[];
}
