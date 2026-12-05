/**
 * The crawl's timing.
 */
export interface ICrabWalkClock {
  /**
   * The whole stride cycles over the travel.
   */
  cycles: number;

  /**
   * One stride, metres.
   */
  stride: number;

  /**
   * The plan's end, seconds.
   */
  end: number;

  /** The start of the travel, seconds. */
  settled: number;

  /**
   * The travel's progress at a time, in cycles.
   */
  progress: (t: number) => number;

  /**
   * The time the progress reaches a cycle count.
   */
  at: (cycle: number) => number;
}
