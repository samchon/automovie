/**
 * How far a person's eyes turn from the gaze straight ahead, in degrees. Both eyes
 * are alike. Every omitted turn takes the mean of adults and two of its deviations.
 */
export interface IAutoMovieHumanEyeTurn {
  /**
   * Turn down. Absent: 63.1.
   *
   * @minimum 0
   * @maximum 180
   */
  down?: number;

  /**
   * Turn up. Absent: 43.1.
   *
   * @minimum 0
   * @maximum 180
   */
  up?: number;

  /**
   * Turn away from the nose. Absent: 57.8.
   *
   * @minimum 0
   * @maximum 180
   */
  outer?: number;

  /**
   * Turn toward the nose. Absent: 59.3.
   *
   * @minimum 0
   * @maximum 180
   */
  inner?: number;
}
