import type { IAutoMoviePhysicalShape } from "@automovie/interface";

/**
 * The other body's barrel, its hull placed in this animal's model space.
 */
export interface IEquineHeadTrajectorySolidObstacle {
  /**
   * The discriminator.
   */
  kind: "solid";

  /**
   * The part id.
   */
  id: string;

  /**
   * The solid.
   */
  shape: IAutoMoviePhysicalShape;
}
