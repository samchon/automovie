import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A bounding ball.
 */
export interface IHumanBall {
  /**
   * Its centre, metres.
   */
  centre: IAutoMovieVector3;

  /**
   * Its radius, metres.
   */
  radius: number;
}
