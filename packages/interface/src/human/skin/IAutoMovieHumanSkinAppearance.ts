import type { IAutoMovieHumanAcne } from "./IAutoMovieHumanAcne";
import type { IAutoMovieHumanFreckles } from "./IAutoMovieHumanFreckles";
import type { IAutoMovieHumanMoles } from "./IAutoMovieHumanMoles";

/** Skin surface finish on top of the identity's pigmentation. */
export interface IAutoMovieHumanSkinAppearance {
  /**
   * Surface oil, from dry (0) to oily (1), dimensionless, after the oiliness
   * parameter of Donner and Jensen (2006, Eurographics Symposium on Rendering).
   *
   * @minimum 0
   * @maximum 1
   */
  oiliness: number;

  /**
   * Requested depth of fine surface wrinkles, from the faint lines of young
   * skin (0) to the deep furrows of old, sun-exposed skin (1), dimensionless.
   *
   * @minimum 0
   * @maximum 1
   */
  wrinkles: number;

  /**
   * Stable unsigned 32-bit seed for surface marks and for the share of white
   * strands in gray hair; omitted, zero. Independent of identity, ancestry and
   * mesh sampling.
   *
   * @type uint32
   */
  seed?: number;

  /** Freckle pigment marks; omitted or zero density/contrast requests no marks. */
  freckles?: IAutoMovieHumanFreckles;

  /** Moles and beauty marks; omitted or zero count/contrast requests none. */
  moles?: IAutoMovieHumanMoles;

  /**
   * Inflamed spots, drawn as colour; omitted or zero density/severity requests
   * none. Shallow papule relief is wanted but not supported, since no measured
   * papule height was found to draw. This is an appearance control, not a
   * diagnosis or scar model.
   */
  acne?: IAutoMovieHumanAcne;
}
