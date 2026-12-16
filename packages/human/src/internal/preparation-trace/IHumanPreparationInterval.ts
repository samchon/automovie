/** Caller interval since the previous boundary. Worker clocks are separate. */
export interface IHumanPreparationInterval {
  readonly stage: string;
  /**
   * Interval start on the caller clock in milliseconds.
   *
   * @minimum 0
   */
  readonly startMs: number;
  /**
   * Interval end on the caller clock in milliseconds.
   *
   * @minimum 0
   */
  readonly endMs: number;
  /**
   * Thread CPU consumed during the interval.
   *
   * @minimum 0
   */
  readonly cpuMs: number;
}
