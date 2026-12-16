/** One non-nested dispatch on a compute worker, in the caller's monotonic clock. */
export interface IHumanWorkerSlice {
  /**
   * Zero-based worker index.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly worker: number;
  readonly operation: string;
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
  /**
   * Logical mesh or field bytes returned by observed dispatches.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly outputBytes: number;
  readonly failed: boolean;
}
