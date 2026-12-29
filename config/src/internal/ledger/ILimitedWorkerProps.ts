import type { PoolOptions, PoolWorker } from "vitest/node";

import type { IUnitStep } from "./IUnitStep";

/** What a worker with a limit for each test file and step is made from. */
export interface ILimitedWorkerProps {
  /** What Vitest hands to a pool for one worker. */
  options: PoolOptions;

  /** Milliseconds that one test file may take, with its loading. */
  limitMs: number;

  /** Milliseconds that one step of a test file may take. */
  stepLimitMs: number;

  /** Make one of Vitest's own workers, not yet started. */
  create(options: PoolOptions): PoolWorker;

  /** Read the last step that the file at an absolute path has begun. */
  readStep(file: string): IUnitStep | undefined;

  /**
   * Receives the absolute path of a file as soon as a limit is over, and the
   * step that was open. With `replayed` the file is played again without it.
   */
  onStop(
    file: string,
    step: IUnitStep | undefined,
    replayed: boolean,
    limit: {
      kind: "file" | "step";
      attempt: number;
      /** The effective expiry in epoch milliseconds, even if the timer fired late. */
      deadline: number;
      limitMs: number;
      elapsedMs: number;
    },
  ): void;
}
