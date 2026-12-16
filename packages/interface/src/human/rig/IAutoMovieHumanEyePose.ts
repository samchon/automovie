/**
 * Gaze of one eye from straight ahead, degrees. The bounds are the engine's
 * conventional eye range (convention).
 */
export interface IAutoMovieHumanEyePose {
  /**
   * Vertical gaze: positive up, negative down, 30 each way.
   *
   * @minimum -30
   * @maximum 30
   */
  vertical?: number;

  /**
   * Horizontal gaze: positive toward the person's left, negative toward the
   * right, 45 each way.
   *
   * @minimum -45
   * @maximum 45
   */
  horizontal?: number;
}
