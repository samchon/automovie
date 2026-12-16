/** Wrist, degrees. */
export interface IAutoMovieHumanWristPose {
  /**
   * Palmar flexion 80, extension 70 (AAOS).
   *
   * @minimum -70
   * @maximum 80
   */
  flexion?: number;

  /**
   * Radial deviation 20, ulnar deviation 30 (recalled, Greene and Heckman
   * 1994).
   *
   * @minimum -30
   * @maximum 20
   */
  radialDeviation?: number;
}
