import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The nostrils' neutral centres and radius in the model's space.
 */
export interface IQuadrupedNostrilsGeometry {
  /**
   * The left nostril's centre.
   */
  left: IAutoMovieVector3;

  /**
   * The right nostril's centre.
   */
  right: IAutoMovieVector3;

  /**
   * Each one's radius, metres.
   */
  radius: number;
}
