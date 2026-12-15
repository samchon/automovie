import type { ResourceLimits } from "node:worker_threads";

import type { IHumanSkinContactWorkerDispatch } from "./IHumanSkinContactWorkerDispatch";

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
  /** Pure in-process dispatcher used when `workerCount === 0`. */
  readonly createFallbackDispatch: () => IHumanSkinContactWorkerDispatch;
}
