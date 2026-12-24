import type { AutoMovieHumanHairColor } from "../skin/AutoMovieHumanHairColor";

/**
 * Eyebrows; the corners of the identity's eyes place and size them. A brow is
 * drawn hair by hair on the skin and moves with it.
 */
export interface IAutoMovieHumanBrowAppearance {
  /** Brow hair colour. */
  color: AutoMovieHumanHairColor;

  /**
   * Factor on the brow's width across its length (Park 2017's widths: 9 mm
   * above the medial canthus, 2 mm at the tail); omitted, 1.
   *
   * @minimum 0.3
   * @maximum 2
   */
  thickness?: number;

  /**
   * How much of the skin the hairs cover, from no brow (0) to the fullest one
   * (1). Every value above 0 grows the same hairs, finer in a sparser brow.
   * Omitted, 0.85.
   *
   * @minimum 0
   * @maximum 1
   */
  density?: number;
}
