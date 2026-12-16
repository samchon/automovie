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
}
