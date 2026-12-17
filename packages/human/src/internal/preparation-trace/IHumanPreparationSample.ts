/** Monotonic caller time and cumulative thread CPU, in milliseconds. */
export interface IHumanPreparationSample {
  /**
   * Monotonic time since the process time origin.
   *
   * @minimum 0
   */
  readonly wallMs: number;
  /**
   * Cumulative user and system CPU time for the sampling thread.
   *
   * @minimum 0
   */
  readonly cpuMs: number;
}
