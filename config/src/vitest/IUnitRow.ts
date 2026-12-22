import type { IHeapUse } from "./IHeapUse";

/**
 * One line of a unit ledger: a test, or a whole file when it names no test. A
 * later line about the same test or file replaces an earlier one.
 */
export interface IUnitRow {
  /** The test file, relative to its package. */
  file: string;

  /** The test's full name. */
  test?: string;

  /** The verdict. A test whose worker died before its end did not run. */
  state: "passed" | "failed" | "skipped" | "not run";

  /** Elapsed milliseconds. */
  ms?: number;

  /** Heap use, unknown where the worker died. */
  heap?: IHeapUse;
}
