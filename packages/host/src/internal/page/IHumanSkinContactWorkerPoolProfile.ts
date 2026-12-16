import type { IHumanSkinContactWorkerBroadcastProfile } from "./IHumanSkinContactWorkerBroadcastProfile";
import type { IHumanSkinContactWorkerJoin } from "./IHumanSkinContactWorkerJoin";
import type { IHumanSkinContactWorkerPhaseProfile } from "./IHumanSkinContactWorkerPhaseProfile";
import type { IHumanSkinContactWorkerSampleProfile } from "./IHumanSkinContactWorkerSampleProfile";
import type { IHumanSkinContactWorkerStats } from "./IHumanSkinContactWorkerStats";

/**
 * Caller-owned mutable opt-in diagnostic profile for
 * `createHumanSkinContactWorkerPool` and `runHumanSkinChild`.
 *
 * Leaving `profile` omitted skips all clock reads and telemetry counters. If
 * a job list or join timeline drops entries, the profile flags truncation.
 */
export interface IHumanSkinContactWorkerPoolProfile {
  /**
   * Resolved worker count. Zero runs the fallback synchronously.
   *
   * @minimum 0
   * @maximum 8
   * @multipleOf 1
   */
  workerCount: number;

  /** Whether deferred worker startup (`deferReady: true`) was requested. */
  deferReady: boolean;

  /**
   * Wall-clock milliseconds spent creating the pool handle and monitor.
   *
   * @minimum 0
   */
  spawnMs: number;

  /**
   * Wall-clock milliseconds waiting for readiness at the first worker operation.
   *
   * @minimum 0
   */
  readyWaitMs: number;

  /**
   * Time joining detached pieces after the caller's body work, before draining replies.
   *
   * @minimum 0
   */
  pieceWaitMs: number;

  /**
   * Time joining outstanding work after a caller overlap throws, before draining replies.
   *
   * @minimum 0
   */
  failedOverlapWaitMs: number;

  /**
   * Supply an empty array to record caller join windows.
   *
   * @maxItems 8192
   */
  readonly joins?: IHumanSkinContactWorkerJoin[];

  /** True only when a join window was omitted, independent of job caps. */
  joinsTruncated: boolean;

  /**
   * Wall-clock milliseconds spent packing `SharedArrayBuffer` geometry views.
   *
   * @minimum 0
   */
  sharedPackMs: number;

  /**
   * Wall-clock milliseconds spent tearing down workers in `pool.close()`.
   *
   * @minimum 0
   */
  closeMs: number;

  /** Region-fit batch timings and counts. */
  readonly fitRegions: IHumanSkinContactWorkerPhaseProfile;

  /** `init-bake` broadcast timings and counts. */
  readonly initBake: IHumanSkinContactWorkerBroadcastProfile;

  /** `sampleWave` timings, counts, and wave-size bounds. */
  readonly sampleWaves: IHumanSkinContactWorkerSampleProfile;

  /** `clear-bake` broadcast timings and counts. */
  readonly clearBake: IHumanSkinContactWorkerBroadcastProfile;

  /** Reset a previously rejected release before binding another context. */
  readonly retryClearBake: IHumanSkinContactWorkerBroadcastProfile;

  /**
   * Bounded per-worker workload and joint-affinity counters.
   *
   * @maxItems 8
   */
  readonly perWorker: IHumanSkinContactWorkerStats[];

  /** True when a worker job list or the caller join timeline lost entries. */
  truncated: boolean;
}
