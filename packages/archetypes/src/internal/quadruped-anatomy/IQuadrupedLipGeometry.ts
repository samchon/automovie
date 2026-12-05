import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The lip's neutral geometry in the model's space.
 */
export interface IQuadrupedLipGeometry {
  /**
   * The root the lip curls about, the capsule's first cap centre.
   */
  root: IAutoMovieVector3;

  /**
   * The free end at the muzzle, the capsule's second cap centre.
   */
  tip: IAutoMovieVector3;

  /**
   * The capsule's radius, metres.
   */
  radius: number;
}
