import type { PoolOptions, PoolWorker } from "vitest/node";

/** What a worker with a limit for each test file is made from. */
export interface ILimitedWorkerProps {
  /** What Vitest hands to a pool for one worker. */
  options: PoolOptions;

  /** Milliseconds that one test file may take, with its loading. */
  limitMs: number;

  /** Make one of Vitest's own workers, not yet started. */
  create(options: PoolOptions): PoolWorker;

  /** Receives the absolute path of a file as soon as its limit is over. */
  onStop(file: string): void;
}
