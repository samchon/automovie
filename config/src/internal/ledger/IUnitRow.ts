import type { IHeapUse } from "./IHeapUse";

/**
 * One line of a unit ledger: a test, or a whole file when it names no test. A
 * later line about the same test or file replaces an earlier one.
 */
export interface IUnitRow {
  /** The test file, relative to its package. */
  file: string;

  /** Vitest's identity of the test, which separates tests of one name. */
  id?: string;

  /** The test's full name. */
  test?: string;

  /**
   * A test left pending without a verdict counts as `not run`. A timeout
   * counts as `not finished`. A reported failure counts as `failed` even
   * after the limit. Either prevents the run from passing.
   */
  state: "passed" | "failed" | "not finished" | "skipped" | "not run";

  /** Elapsed milliseconds. */
  ms?: number;

  /**
   * Error stacks or messages in report order, or why a worker stopped.
   */
  reason?: string;

  /** Heap use, unknown where the worker died. */
  heap?: IHeapUse;
}
