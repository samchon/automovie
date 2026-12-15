import type { IHumanSkinContactWorkerBroadcastProfile } from "./IHumanSkinContactWorkerBroadcastProfile";
import type { IHumanSkinContactWorkerPhaseProfile } from "./IHumanSkinContactWorkerPhaseProfile";
import type { IHumanSkinContactWorkerSampleProfile } from "./IHumanSkinContactWorkerSampleProfile";
import type { IHumanSkinContactWorkerStats } from "./IHumanSkinContactWorkerStats";

/**
 * Caller-owned mutable opt-in diagnostic profile for
 * `createHumanSkinContactWorkerPool` and `runHumanSkinChild`.
 *
 * Leaving `profile` omitted skips all clock reads and telemetry counters. All
 * per-worker lists stay bounded (`<= 8` workers, `<= 64` distinct job indices
 * per worker), setting `truncated = true` if any bound is reached instead of
 * chopping JSON output.
 */
export interface IHumanSkinContactWorkerPoolProfile {
  /** Resolved compute worker thread count (`0` for synchronous fallback). */
  workerCount: number;

  /** Whether deferred worker startup (`deferReady: true`) was requested. */
  deferReady: boolean;

  /** Wall-clock milliseconds spent creating the pool handle and monitor. */
  spawnMs: number;

  /** Wall-clock milliseconds blocked in `waitReady()` on first `runContact`. */
  readyWaitMs: number;

  /** Wall-clock milliseconds spent packing `SharedArrayBuffer` geometry views. */
  sharedPackMs: number;

  /** Wall-clock milliseconds spent tearing down workers in `pool.close()`. */
  closeMs: number;

  /** Region-fit batch timings and counts. */
  readonly fitRegions: IHumanSkinContactWorkerPhaseProfile;

  /** `init-bake` broadcast timings and counts. */
  readonly initBake: IHumanSkinContactWorkerBroadcastProfile;

  /** `sampleWave` timings, counts, and wave-size bounds. */
  readonly sampleWaves: IHumanSkinContactWorkerSampleProfile;

  /** `clear-bake` broadcast timings and counts. */
  readonly clearBake: IHumanSkinContactWorkerBroadcastProfile;

  /** Bounded per-worker workload and joint-affinity counters. */
  readonly perWorker: IHumanSkinContactWorkerStats[];

  /** True when any bounded per-worker list reached its safety cap. */
  truncated: boolean;
}
