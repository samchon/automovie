import type { ResourceLimits } from "node:worker_threads";

import type { IHumanSkinContactWorkerDispatch } from "./IHumanSkinContactWorkerDispatch";
import type { IHumanSkinContactWorkerPoolProfile } from "./IHumanSkinContactWorkerPoolProfile";

/** Configuration for `createHumanSkinContactWorkerPool`. */
export interface IHumanSkinContactWorkerPoolOptions {
  /**
   * Number of `worker_threads` workers (`0` selects synchronous fallback with
   * no worker threads spawned; `1` spawns one worker for 1/N parity checks).
   */
  readonly workerCount: number;
  /** Absolute bundle path or inline JS source when `eval` is true. */
  readonly workerScript: string;
  /** Evaluate `workerScript` as inline source instead of a file path. */
  readonly eval?: boolean;
  /** Maximum milliseconds to wait for the worker ready handshake. */
  readonly startupTimeoutMs?: number;
  /** Maximum milliseconds to wait for one synchronous batch wave. */
  readonly timeoutMs?: number;
  /**
   * Optional V8 isolate `resourceLimits` forwarded to each compute worker.
   * Keeps `execArgv: []` safe while bounding aggregate worker heap usage.
   */
  readonly resourceLimits?: ResourceLimits;
  /**
   * Start spawning compute workers immediately without awaiting readiness before
   * returning the pool handle. The first `runContact` call synchronizes on the
   * shared `CTRL_READY` slot via `Atomics.wait`, overlapping worker bundle parse
   * with single-threaded construction and realization.
   */
  readonly deferReady?: boolean;
  /**
   * Defer spawning the monitor and compute workers until `pool.prepare()` or
   * the first `runContact` call (implies `deferReady: true`), preventing early
   * worker bundle-parse contention during CPU-bound construction and realization.
   */
  readonly deferSpawn?: boolean;
  /** Pure in-process dispatcher used when `workerCount === 0`. */
  readonly createFallbackDispatch: () => IHumanSkinContactWorkerDispatch;
  /**
   * Optional caller-owned opt-in profile record collecting worker boot, wait,
   * SharedArrayBuffer packing, batch, and per-worker counters. Absent skips all
   * clock reads and telemetry allocations.
   */
  readonly profile?: IHumanSkinContactWorkerPoolProfile;
}
