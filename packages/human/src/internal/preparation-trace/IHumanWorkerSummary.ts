/** Worker occupancy and CPU exclude unobserved startup, cloning and teardown. */
export interface IHumanWorkerSummary {
  /**
   * Elapsed duration of the union of all dispatch windows.
   *
   * @minimum 0
   */
  readonly activeMs: number;
  /**
   * Thread CPU summed over observed dispatches.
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
  /**
   * Dispatches that threw before producing a result.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly failures: number;
}
