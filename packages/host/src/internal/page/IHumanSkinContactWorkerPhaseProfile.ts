/**
 * Aggregated wall-clock timings and batch counts for one contact worker phase
 * (`fitRegions` or `sampleWaves`).
 */
export interface IHumanSkinContactWorkerPhaseProfile {
  /** Number of top-level invocations of this phase. */
  calls: number;

  /** Total task or sample items submitted across all invocations. */
  items: number;

  /** Batches dispatched through the lock-free atomic work queue. */
  queueBatches: number;

  /** Batches dispatched through static contiguous range slicing. */
  sliceBatches: number;

  /** Total wall-clock milliseconds spent in this phase. */
  totalMs: number;

  /** Wall-clock milliseconds blocked in `Atomics.wait` for worker completion. */
  waitMs: number;

  /** Wall-clock milliseconds spent draining replies and scattering outputs. */
  drainMs: number;
}
