import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The height and the direction in which it increases.
 */
export interface IHumanArmSurfaceLiftReading {
  /**
   * Signed clearance, metres.
   */
  metres: number;

  /**
   * The direction of positive change in world coordinates.
   */
  normal: IAutoMovieVector3;
}
