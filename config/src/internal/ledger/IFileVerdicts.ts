import type { IUnitRow } from "./IUnitRow";

/** The latest lines of a ledger about one test file. */
export interface IFileVerdicts {
  /** The file's own line. */
  row: IUnitRow;

  /** The line of each test in it, by Vitest's identity of the test. */
  tests: Map<string, IUnitRow>;
}
