/**
 * One eye opening measured between the Farkas landmarks, in millimetres.
 * Fissure length follows the [FaceBase inter-landmark
 * protocol](https://www.facebase.org/resources/human/facial_norms/notes/).
 */
export interface IAutoMovieHumanEye {
  /**
   * Euclidean three-dimensional distance from endocanthion to exocanthion.
   *
   * @minimum 10
   * @maximum 50
   */
  palpebralFissureLength: number;

  /**
   * Upper to lower lid margin at the pupil, eye open at rest.
   *
   * @minimum 3
   * @maximum 20
   */
  palpebralFissureHeight: number;
}
