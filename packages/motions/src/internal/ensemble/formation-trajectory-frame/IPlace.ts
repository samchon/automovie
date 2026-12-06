import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A frame's origin and heading at a second.
 */
export interface IPlace {
  /**
   * The frame's origin, world metres.
   */
  at: IAutoMovieVector3;

  /**
   * The frame's heading, degrees about +Y from +Z.
   */
  heading: number;
}
