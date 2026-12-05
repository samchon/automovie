import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A ball where it is.
 */
export interface IBall {
  /**
   * Its centre, world metres.
   */
  centre: IAutoMovieVector3;

  /**
   * Its radius, metres.
   */
  radius: number;
}
