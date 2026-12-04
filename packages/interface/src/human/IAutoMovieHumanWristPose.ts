/** Wrist, degrees. */
export interface IAutoMovieHumanWristPose {
  /**
   * Palmar flexion 80, extension 70 (AAOS).
   *
   * Accepted range [-70, 80].
   */
  flexion?: number;

  /**
   * Radial deviation 20, ulnar deviation 30 (recalled, Greene and Heckman
   * 1994).
   *
   * Accepted range [-30, 20].
   */
  radialDeviation?: number;
}
