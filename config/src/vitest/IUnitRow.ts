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

  /** The verdict. A test whose worker died before its end did not run. */
  state: "passed" | "failed" | "skipped" | "not run";

  /** Elapsed milliseconds. */
  ms?: number;

  /** Why a case failed. The unit suites leave it to Vitest's report. */
  reason?: string;

  /** Heap use, unknown where the worker died. */
  heap?: IHeapUse;
}
