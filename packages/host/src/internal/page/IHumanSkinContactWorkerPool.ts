import type { IHumanSkinContactRunner } from "./IHumanSkinContactRunner";

/** Active CLI `worker_threads` pool (or synchronous fallback) for contact baking. */
export interface IHumanSkinContactWorkerPool {
  /** Number of active `worker_threads` workers (`0` means synchronous fallback). */
  readonly workerCount: number;
  /** Run independent piece requests alongside the caller's body realization. */
  runPieces?<T>(
    tasks: readonly unknown[],
    body: () => T,
  ): [T, unknown[]];
  /** Deterministic session runner placing all task results at their input index. */
  readonly runContact: IHumanSkinContactRunner;
  /**
   * Begin spawning compute workers when created with `deferSpawn: true`.
   * Idempotent; no-op when workers are already started or `workerCount === 0`.
   */
  prepare?(): void;
  /** Terminate all worker threads and release their message ports. */
  close(): Promise<void>;
}
