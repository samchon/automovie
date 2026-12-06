import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The jaw's neutral geometry in the model's space.
 */
export interface IQuadrupedJawGeometry {
  /**
   * The temporomandibular hinge, the capsule's upper cap centre.
   */
  hinge: IAutoMovieVector3;

  /**
   * The chin, the capsule's lower cap centre.
   */
  chin: IAutoMovieVector3;

  /**
   * The capsule's radius, metres.
   */
  radius: number;

  /**
   * The unit lateral axis the jaw opens about, pointing to the animal's left.
   */
  axis: IAutoMovieVector3;
}
