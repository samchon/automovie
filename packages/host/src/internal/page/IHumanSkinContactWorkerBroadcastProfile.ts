/**
 * Aggregated timing counts for `initBake` and `clearBake` broadcasts in the CLI
 * contact worker pool.
 */
export interface IHumanSkinContactWorkerBroadcastProfile {
  /** Number of broadcast invocations. */
  calls: number;

  /** Total wall-clock milliseconds spent in this broadcast stage. */
  totalMs: number;

  /** Wall-clock milliseconds blocked in `Atomics.wait`. */
  waitMs: number;
}
