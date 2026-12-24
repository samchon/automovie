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
   * The verdict. A test whose worker died before its end did not run. A test or
   * a file that reached its time limit is `not finished`: it hangs or is slow,
   * and nothing says that its result is wrong. A run with one does not pass.
   */
  state: "passed" | "failed" | "not finished" | "skipped" | "not run";

  /** Elapsed milliseconds. */
  ms?: number;

  /**
   * Why a case failed or did not finish. The unit suites state it for a stopped
   * file and leave the rest to Vitest's report.
   */
  reason?: string;

  /** Heap use, unknown where the worker died. */
  heap?: IHeapUse;
}
