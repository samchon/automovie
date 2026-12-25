/** Dye that lies on every hair along a part of its length. */
export interface IAutoMovieHumanHairDye {
  /** Colour that it leaves at full strength, sRGB `#RRGGBB`. */
  color: string;

  /**
   * Share of the hair's own colour that it takes away.
   *
   * @minimum 0
   * @maximum 1
   */
  strength: number;

  /**
   * Where it begins, as a share of the hair from its root (0) to its tip (1).
   *
   * @minimum 0
   * @maximum 1
   */
  from: number;

  /**
   * Where it ends, as a share of the hair from its root (0) to its tip (1).
   *
   * @minimum 0
   * @maximum 1
   */
  to: number;
}
