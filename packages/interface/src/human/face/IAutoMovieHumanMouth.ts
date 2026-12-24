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
   * @minimum 15
   * @maximum 90
   */
  width: number;

  /**
   * Labiale superius to stomion.
   *
   * @minimum 1
   * @maximum 25
   */
  upperVermilionHeight: number;

  /**
   * Stomion to labiale inferius.
   *
   * @minimum 1
   * @maximum 25
   */
  lowerVermilionHeight: number;

  /**
   * How far the two peaks of the border of the upper lip stand above its middle. Absent, it
   * follows from `upperVermilionHeight` by a share read on one woman.
   *
   * @minimum 0
   * @maximum 8
   */
  cupidsBowHeight?: number;

  /**
   * How far the corners lie below stomion (negative: above). Absent: 0.077 of `width`, read
   * on one woman.
   *
   * @minimum -10
   * @maximum 15
   */
  commissureDrop?: number;

  /**
   * How far the upper lip hangs down in its middle. Absent: 0.012 of `width`, read on one
   * woman.
   *
   * @minimum 0
   * @maximum 5
   */
  tubercleHeight?: number;

  /** Teeth behind the lips. Without them the published means of adults hold. */
  dentition?: IAutoMovieHumanDentition;
}
