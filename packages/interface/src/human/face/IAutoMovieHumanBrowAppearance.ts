import type { AutoMovieHumanHairColor } from "../skin/AutoMovieHumanHairColor";

/**
 * Eyebrows; the corners of the identity's eyes place and size them. A brow is
 * drawn hair by hair on thin strips that lie over the skin and move with it.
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
   * How densely the hairs grow, from no brow (0) to the fullest one (1). Any
   * value above 0 draws a brow: the sparsest still has more than half the hairs
   * of the fullest, only thinner and fainter. Omitted, 0.85.
   *
   * @minimum 0
   * @maximum 1
   */
  density?: number;
}
