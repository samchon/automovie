/** Active stack frame for exclusive realization phase timing. */
export interface IRealizationProfilerFrame {
  /** Monotonic start timestamp in milliseconds. */
  readonly start: number;

  /** Cumulative elapsed milliseconds of direct child frames. */
  childMs: number;
}
