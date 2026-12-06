/**
 * One eye opening measured between the Farkas landmarks, in millimetres.
 * Fissure length follows the [FaceBase inter-landmark
 * protocol](https://www.facebase.org/resources/human/facial_norms/notes/).
 */
export interface IAutoMovieHumanEye {
  /**
   * Euclidean three-dimensional distance from endocanthion to exocanthion.
   *
   * Accepted range [10, 50].
   */
  palpebralFissureLength: number;

  /**
   * Upper to lower lid margin at the pupil, eye open at rest.
   *
   * Accepted range [3, 20].
   */
  palpebralFissureHeight: number;
}
