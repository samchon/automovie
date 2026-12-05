import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A round bar of the other body.
 */
export interface IEquineHeadTrajectoryBarObstacle {
  /**
   * The discriminator.
   */
  kind: "bar";

  /**
   * The bar's part id.
   */
  id: string;

  /**
   * One end.
   */
  from: IAutoMovieVector3;

  /**
   * The other end.
   */
  to: IAutoMovieVector3;

  /**
   * The radius.
   */
  radius: number;
}
