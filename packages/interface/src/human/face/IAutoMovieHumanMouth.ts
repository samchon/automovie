/**
 * Euclidean three-dimensional distances on the resting mouth with closed lips,
 * in millimetres, following the [FaceBase inter-landmark
 * protocol](https://www.facebase.org/resources/human/facial_norms/notes/).
 */
export interface IAutoMovieHumanMouth {
  /**
   * Cheilion to cheilion.
   *
   * Accepted range [15, 90].
   */
  width: number;

  /**
   * Labiale superius to stomion.
   *
   * Accepted range [1, 25].
   */
  upperVermilionHeight: number;

  /**
   * Stomion to labiale inferius.
   *
   * Accepted range [1, 25].
   */
  lowerVermilionHeight: number;
}
