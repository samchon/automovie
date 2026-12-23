import type { IAutoMovieHumanAcne } from "./IAutoMovieHumanAcne";
import type { IAutoMovieHumanFreckles } from "./IAutoMovieHumanFreckles";
import type { IAutoMovieHumanMoles } from "./IAutoMovieHumanMoles";
import type { IAutoMovieHumanSkinMarks } from "./IAutoMovieHumanSkinMarks";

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
   * Stable unsigned 32-bit seed for surface marks without a seed of their own,
   * the mottling of the face, pores, lines and the share of white strands in
   * gray hair; omitted, zero. Independent of identity, ancestry and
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

  /**
   * Marks by kind, all in one form. They add to `freckles`, `moles` and `acne`,
   * whose patterns are their own.
   */
  marks?: IAutoMovieHumanSkinMarks;

  /**
   * Redness of the cheeks, the nose and the ears, from none (0) through the usual
   * one (0.5) to twice that (1), dimensionless; omitted, 0.5.
   *
   * @minimum 0
   * @maximum 1
   */
  flush?: number;

  /**
   * Darkness of the skin under the eyes, from none (0) through the usual one
   * (0.5) to twice that (1), dimensionless; omitted, 0.5.
   *
   * @minimum 0
   * @maximum 1
   */
  eyeShade?: number;

  /**
   * Depth and shade of the pores and the fine grain of the face, from none (0)
   * through the usual one (0.5) to twice that (1), dimensionless; omitted, 0.5.
   *
   * @minimum 0
   * @maximum 1
   */
  pores?: number;
}
