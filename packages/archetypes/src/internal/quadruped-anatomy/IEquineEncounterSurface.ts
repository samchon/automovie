import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A point on a body's surface and its outward normal.
 */
export interface IEquineEncounterSurface {
  /**
   * The point, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The unit outward normal.
   */
  normal: IAutoMovieVector3;
}
