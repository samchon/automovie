/**
 * Euclidean three-dimensional distances between the Farkas landmarks, in
 * millimetres, following the [FaceBase inter-landmark
 * protocol](https://www.facebase.org/resources/human/facial_norms/notes/).
 */
export interface IAutoMovieHumanNose {
  /**
   * Alare to alare.
   *
   * Accepted range [10, 70].
   */
  width: number;

  /**
   * Nasion to subnasale.
   *
   * Accepted range [15, 90].
   */
  height: number;

  /**
   * Subnasale to pronasale.
   *
   * Accepted range [4, 45].
   */
  protrusion: number;
}
