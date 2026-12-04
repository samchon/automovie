/** Hip joint, degrees. */
export interface IAutoMovieHumanHipPose {
  /**
   * Flexion 132.1, extension 17.75 (measured).
   *
   * Accepted range [-17.75, 132.1].
   */
  flexion?: number;

  /**
   * Abduction 40, adduction 20 (AAOS).
   *
   * Accepted range [-20, 40].
   */
  abduction?: number;

  /**
   * External rotation 45, internal rotation 45 (recalled, Greene and Heckman
   * 1994).
   *
   * Accepted range [-45, 45].
   */
  rotation?: number;
}
