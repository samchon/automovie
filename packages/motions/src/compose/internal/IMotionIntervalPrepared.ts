/*
 * Fixed-interval scalar readers with the clock's existing rules.
 */
export interface IMotionIntervalPrepared {
  /*
   * Uniform progress at action-local seconds over this fixed interval.
   */
  linear(seconds: number): number;

  /*
   * Flash and Hogan minimum-jerk progress at action-local seconds.
   */
  progress(seconds: number): number;
}
