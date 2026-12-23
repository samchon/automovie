/**
 * Measures of a person's eyeballs, in millimetres. Both eyes are alike. Every
 * omitted measure takes the published mean of adults.
 */
export interface IAutoMovieHumanEyeGlobeMeasures {
  /**
   * Diameter at the equator, across the gaze.
   *
   * @minimum 15
   * @maximum 32
   */
  diameter?: number;

  /**
   * Length from the apex of the cornea to the posterior pole.
   *
   * @minimum 15
   * @maximum 36
   */
  axialLength?: number;

  /**
   * Radius of the cornea's front. It must exceed half the diameter of the iris.
   *
   * @minimum 5
   * @maximum 12
   */
  cornealRadius?: number;

  /**
   * Visible diameter of the iris, from white to white.
   *
   * @minimum 7
   * @maximum 16
   */
  irisDiameter?: number;

  /**
   * Diameter of the pupil.
   *
   * @minimum 1
   * @maximum 9
   */
  pupilDiameter?: number;
}
