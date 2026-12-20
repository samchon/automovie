import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A plan box in world metres; Y is ignored.
 */
export interface ISliceWindow {
  /**
   * The least corner.
   */
  min: IAutoMovieVector3;

  /**
   * The greatest corner.
   */
  max: IAutoMovieVector3;
}
