import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An obstacle where it stands.
 */
export interface IObstacle {
  /**
   * The middle of its near side on the floor, world metres.
   */
  at: IAutoMovieVector3;

  /**
   * Its height, metres.
   */
  height: number;

  /**
   * Its depth across the near side, metres.
   */
  depth: number;
}
