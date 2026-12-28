import type { IAutoMovieHumanDentition } from "./IAutoMovieHumanDentition";

/**
 * Euclidean three-dimensional distances on the resting mouth with closed lips,
 * in millimetres, following the [FaceBase inter-landmark
 * protocol](https://www.facebase.org/resources/human/facial_norms/notes/).
 */
export interface IAutoMovieHumanMouth {
  /**
   * Cheilion to cheilion.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Labiale superius to stomion.
   *
   * @exclusiveMinimum 0
   */
  upperVermilionHeight: number;

  /**
   * Stomion to labiale inferius.
   *
   * @exclusiveMinimum 0
   */
  lowerVermilionHeight: number;

  /**
   * How far the two peaks of the border of the upper lip stand above its middle. Absent, it
   * follows from `upperVermilionHeight` by a share read on one woman.
   *
   * @minimum 0
   */
  cupidsBowHeight?: number;

  /**
   * How far the corners lie below stomion. Negative values raise the corners
   * above stomion and zero keeps them level with it. If omitted, the drop is
   * 0.008 times `width` (0.4 mm for a 50 mm mouth).
   */
  commissureDrop?: number;

  /**
   * How far the tubercle lowers the middle of the upper lip. If omitted, the
   * height is 0.014 times `width` (0.7 mm for a 50 mm mouth). Zero removes
   * this central dip.
   *
   * @minimum 0
   */
  tubercleHeight?: number;

  /** Teeth behind the lips. Without them the published means of adults hold. */
  dentition?: IAutoMovieHumanDentition;
}
