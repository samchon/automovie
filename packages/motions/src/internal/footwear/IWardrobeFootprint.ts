import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The bounds of a foot's colliders in a frame, metres.
 */
export interface IWardrobeFootprint {
  /**
   * The least corner.
   */
  min: IAutoMovieVector3;

  /**
   * The greatest corner.
   */
  max: IAutoMovieVector3;
}
