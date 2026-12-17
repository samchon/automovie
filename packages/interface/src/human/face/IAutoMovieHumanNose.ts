/**
 * Euclidean three-dimensional distances between the Farkas landmarks, in
 * millimetres, following the [FaceBase inter-landmark
 * protocol](https://www.facebase.org/resources/human/facial_norms/notes/).
 */
export interface IAutoMovieHumanNose {
  /**
   * Alare to alare.
   *
   * @minimum 10
   * @maximum 70
   */
  width: number;

  /**
   * Nasion to subnasale.
   *
   * @minimum 15
   * @maximum 90
   */
  height: number;

  /**
   * Subnasale to pronasale.
   *
   * @minimum 4
   * @maximum 45
   */
  protrusion: number;
}
