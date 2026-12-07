/**
 * One admitted effort's recovery, prepared for the free breathing clock.
 */
export interface IEquineBreathingRecovery {
  /**
   * Its start, seconds.
   */
  start: number;

  /**
   * Its window, seconds.
   */
  duration: number;

  /**
   * Its rate above rest at its start, breaths per minute.
   */
  rate: number;

  /**
   * Its depth above rest at its start, metres of radius.
   */
  depth: number;

  /**
   * The extra cycles every earlier recovery completed.
   */
  completed: number;

  /**
   * Its rate excess times its window, breaths per minute times seconds.
   */
  integral: number;
}
