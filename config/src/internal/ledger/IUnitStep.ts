/** One step of a test file, written as it begins and open until the next one. */
export interface IUnitStep {
  /** The test file, relative to its package. */
  file: string;

  /** Vitest's identity of the test or suite, which the loading of a file lacks. */
  id?: string;

  /** The test's full name, or what else the file is doing. */
  name: string;

  /** When the step began, in milliseconds since the epoch. */
  at: number;

  /** The fork that emitted the step. Older ledgers may lack it. */
  worker?: number;

  /** One-based file attempt. A replay starts a fresh attempt. */
  attempt?: number;

  /** A restored verdict opens no step. A body keeps the test's original clock. */
  phase?: "loading" | "hooks" | "test" | "body" | "stopped" | "restored";

  /** Time at which Vitest entered the callback after setup, in epoch milliseconds. */
  enteredAt?: number;

  /**
   * Declared timeout of this test or suite hook in milliseconds, when greater
   * than zero. The limited worker honors it whenever it exceeds the shared step
   * limit, up to the file limit.
   */
  limitMs?: number;

  /** Only the return from a finished test can carry its verdict into the next hooks. */
  finished?: {
    id: string;
    name: string;
    /** Vitest's result and metadata, including the individual attempts and their errors. */
    data: string;
    /** Outcome recorded before the parent receives a reporter event. */
    state?: "pass" | "fail";
  };
}
