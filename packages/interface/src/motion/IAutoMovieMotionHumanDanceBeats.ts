/**
 * A dance's beat clock (`prepareDanceBeats`): beat `k`, from 1, falls at
 * `at(k)` action seconds. An exact score can give the beats unequal intervals.
 */
export interface IAutoMovieMotionHumanDanceBeats {
  /** Mean seconds between beats, or the free tempo's interval. */
  period: number;

  /** Seconds from the action's start to the first beat. */
  lead: number;

  /** How many beats. */
  count: number;

  /**
   * The seconds of a beat.
   *
   * @param k The beat, from 1; a fraction falls between beats.
   * @returns Action seconds.
   */
  at(k: number): number;
}
