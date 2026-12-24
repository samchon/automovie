/**
 * Measures of a person's eyeballs, in millimetres. Both eyes are alike. Every
 * omitted measure takes the published mean of adults.
 */
export interface IAutoMovieHumanEyeGlobeMeasures {
  /**
   * Diameter at the equator, across the gaze.
   *
   * @exclusiveMinimum 0
   */
  diameter?: number;

  /**
   * Length from the apex of the cornea to the posterior pole.
   *
   * @exclusiveMinimum 0
   */
  axialLength?: number;

  /**
   * Radius of the cornea's front. It must exceed half the diameter of the iris.
   *
   * @exclusiveMinimum 0
   */
  cornealRadius?: number;

  /**
   * Visible diameter of the iris, from white to white.
   *
   * @exclusiveMinimum 0
   */
  irisDiameter?: number;

  /**
   * Diameter of the pupil.
   *
   * @exclusiveMinimum 0
   */
  pupilDiameter?: number;
}
