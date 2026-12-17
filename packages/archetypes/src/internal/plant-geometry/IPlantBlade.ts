import type { IAutoMovieVector3 } from "@automovie/interface";

/** One ribbon with a curved midrib: a petal, a grass blade or a leaf. */
export interface IPlantBlade {
  /** The midrib's foot, metres. */
  base: IAutoMovieVector3;

  /** Unit tangent of the midrib at its foot. */
  direction: IAutoMovieVector3;

  /** Unit normal of the upper face at the foot, square to `direction`. */
  normal: IAutoMovieVector3;

  /** Arc length of the midrib, metres. */
  length: number;

  /** Greatest half width before `flare`, metres. */
  halfWidth: number;

  /**
   * Exponent of the width's sine over the length: below 1 gives a blunt blade,
   * above 1 a slender one.
   */
  shape: number;

  /** Shift of the width toward the tip, or the base when negative. */
  flare: number;

  /**
   * Turn of the midrib from foot to tip, radians, along one circular arc. A
   * positive bend droops away from the upper face.
   */
  bend: number;

  /** Rise of each edge over the midrib as a share of the half width there. */
  fold: number;

  /** Turn of the tip about the midrib, radians. */
  twist: number;

  /** Quads along the blade, at least 1. */
  rows: number;

  /** Quads across the blade, at least 1. */
  columns: number;

  /** Linear RGB multiplier of the blade, each in `[0, 1]`. */
  tint: readonly [number, number, number];
}
