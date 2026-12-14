import type { IHumanSkinContactRunner } from "./IHumanSkinContactRunner";

/** Active CLI `worker_threads` pool (or synchronous fallback) for contact baking. */
export interface IHumanSkinContactWorkerPool {
  /** Number of active `worker_threads` workers (`0` means synchronous fallback). */
  readonly workerCount: number;
  /** Deterministic session runner placing all task results at their input index. */
  readonly runContact: IHumanSkinContactRunner;
  /** Terminate all worker threads and release their message ports. */
  close(): Promise<void>;
}
