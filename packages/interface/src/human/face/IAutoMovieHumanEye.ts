/**
 * One eye opening measured between the Farkas landmarks, lengths in millimetres.
 * Fissure length follows the [FaceBase inter-landmark
 * protocol](https://www.facebase.org/resources/human/facial_norms/notes/).
 */
export interface IAutoMovieHumanEye {
  /**
   * Euclidean three-dimensional distance from endocanthion to exocanthion.
   *
   * @exclusiveMinimum 0
   */
  palpebralFissureLength: number;

  /**
   * Upper to lower lid margin at the pupil, eye open at rest.
   *
   * @exclusiveMinimum 0
   */
  palpebralFissureHeight: number;

  /**
   * Canthal tilt: how far the line from the inner to the outer corner rises above the
   * horizontal, seen from the front, degrees (negative: it falls). Absent: 6.4, read on
   * one woman.
   *
   * @minimum -90
   * @maximum 90
   */
  canthalTilt?: number;

  /**
   * Margin of the upper lid to its crease above the pupil, eye open. Absent: 3.2, read on
   * one woman.
   *
   * @minimum 0
   */
  creaseHeight?: number;

  /**
   * How far the skin goes back in the crease of the upper lid. 0 is a lid without a crease,
   * and without the fold above it. Absent: 0.11, read on one woman.
   *
   * @minimum 0
   */
  creaseDepth?: number;
}
