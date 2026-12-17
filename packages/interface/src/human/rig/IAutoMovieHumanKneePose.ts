/** Knee, degrees. */
export interface IAutoMovieHumanKneePose {
  /**
   * Flexion 139.8, hyperextension 1.3 (measured).
   *
   * @minimum -1.3
   * @maximum 139.8
   */
  flexion?: number;

  /**
   * Tibial rotation, external 35 and internal 25 (convention). With range
   * clamping enabled, the evaluator multiplies these bounds by flexion / 90
   * clamped to [0, 1], using admitted knee flexion. A straight or hyperextended
   * knee then has zero rotational range; flexion of at least 90 degrees uses
   * the full range.
   *
   * @minimum -25
   * @maximum 35
   */
  rotation?: number;
}
