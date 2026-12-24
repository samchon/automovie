import type { AutoMovieHumanIrisColor } from "./AutoMovieHumanIrisColor";
import type { IAutoMovieHumanIris } from "./IAutoMovieHumanIris";

/**
 * How one eye looks. Its size belongs to the face.
 *
 * The defaults are an artist's and not measured.
 */
export interface IAutoMovieHumanEyeAppearance {
  /** Colour of this iris; omitted, the person's `iris`. */
  iris?: AutoMovieHumanIrisColor | IAutoMovieHumanIris;

  /**
   * Number of fibres around the iris; omitted, 180.
   *
   * @type uint32
   * @minimum 8
   * @maximum 1000
   */
  fibers?: number;

  /**
   * Contrast of the fibres, from a smooth iris (0) to a coarse one (1),
   * dimensionless; omitted, 0.58.
   *
   * @minimum 0
   * @maximum 1
   */
  contrast?: number;

  /**
   * Strength of the coloured ring around the pupil, dimensionless; omitted, 0.38.
   *
   * @minimum 0
   * @maximum 1
   */
  ring?: number;

  /**
   * Width of the dark edge of the iris as a share of its radius; omitted, 0.085.
   *
   * @minimum 0
   * @maximum 1
   */
  limbalWidth?: number;

  /**
   * Darkness of that edge, from none (0) to black (1), dimensionless; omitted, 0.75.
   *
   * @minimum 0
   * @maximum 1
   */
  limbalDarkness?: number;

  /**
   * Number of vessels that start around the white; omitted, 52.
   *
   * @type uint32
   * @minimum 0
   * @maximum 400
   */
  vessels?: number;

  /**
   * Blood in the white over that of a rested eye (1). Zero shows no vessel and no
   * red corner. Omitted, 1.
   *
   * @minimum 0
   * @maximum 4
   */
  redness?: number;

  /**
   * Unsigned 32-bit seed of the fibres and vessels. Omitted, each eye derives one of
   * its own from the seed of the skin.
   *
   * @type uint32
   */
  seed?: number;
}
