import type { IAutoMovieHumanSkinMarks } from "./IAutoMovieHumanSkinMarks";
import type { IAutoMovieHumanSkinPaint } from "./IAutoMovieHumanSkinPaint";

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
   * gray hair. Omitted, the prepared skin gives one, so that no two people share a
   * pattern. State one to keep the pattern when the measures of the person change.
   *
   * @type uint32
   */
  seed?: number;

  /** Freckles, moles, scars and every other mark by kind, all in one form. */
  marks?: IAutoMovieHumanSkinMarks;

  /** Optional skin colours, tattoos and scale relief in the neutral pose. */
  paint?: IAutoMovieHumanSkinPaint;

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
