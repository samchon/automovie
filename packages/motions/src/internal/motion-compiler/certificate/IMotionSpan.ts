/** A closed span of seconds. */
export interface IMotionSpan {
  /** First second. */
  start: number;

  /** Last second, not before `start`. */
  end: number;
}
