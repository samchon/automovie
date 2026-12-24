/**
 * The nose. Its distances are Euclidean and three-dimensional between the Farkas
 * landmarks, in millimetres, following the [FaceBase inter-landmark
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

  /**
   * Long axis of the opening of a nostril, seen from below. Absent: 0.27 of `width`, read
   * on one woman.
   *
   * @minimum 2
   * @maximum 30
   */
  nostrilLength?: number;

  /**
   * Short axis of that opening. Absent: 0.17 of `width`, read on one woman.
   *
   * @minimum 1
   * @maximum 20
   */
  nostrilBreadth?: number;

  /**
   * Angle between the long axis of a nostril and the columella, seen from below, degrees,
   * positive when its front end leans to the midline. Absent: 23.9, read on one woman.
   *
   * @minimum -10
   * @maximum 90
   */
  nostrilAngle?: number;
}
