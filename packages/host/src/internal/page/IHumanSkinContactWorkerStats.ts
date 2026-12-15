/**
 * Bounded per-worker workload counters collected during one opt-in CLI contact
 * worker pool profile run.
 */
export interface IHumanSkinContactWorkerStats {
  /** Zero-based compute worker index inside the pool (`0 <= workerId < 8`). */
  readonly workerId: number;

  /** Region-fit tasks completed by this worker. */
  fitTasks: number;

  /** Contact sample requests completed by this worker. */
  sampleRequests: number;

  /**
   * Sorted unique `jobIndex` values observed on this worker across all sample
   * waves, bounded to `MAX_TRACKED_DISTINCT_JOBS` entries.
   */
  readonly distinctJobs: number[];

  /** True when this worker observed a distinct `jobIndex` beyond the 64-entry cap. */
  distinctJobsTruncated: boolean;

  /** Zero-copy transferable `ArrayBuffer`s posted back by this worker. */
  transferableBuffers: number;
}
