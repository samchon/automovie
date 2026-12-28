import type { IFileVerdicts } from "./IFileVerdicts";
import type { IUnitRow } from "./IUnitRow";
import { countVerdicts } from "./countVerdicts.ts";
import { mebibytes } from "./mebibytes.ts";

/**
 * Summarize a ledger: the count of each verdict, every file with its heap
 * use, and the name of every test that did not pass.
 */
export function describeUnits(rows: readonly IUnitRow[]): { lines: string[]; recap: string } {
  const files: Map<string, IFileVerdicts> = new Map();
  for (const row of rows) {
    let entry: IFileVerdicts | undefined = files.get(row.file);
    if (entry === undefined) {
      entry = { row: { file: row.file, state: "not run" }, tests: new Map() };
      files.set(row.file, entry);
    }
    if (row.test === undefined) entry.row = row;
    else entry.tests.set(row.id ?? row.test, row);
  }
  const details: string[] = [];
  const failures: string[] = [];
  const suiteErrors: string[] = [];
  let total = 0;
  const fileCounts = countVerdicts(fileStates());
  const testCounts = countVerdicts(testStates());
  return {
    lines: [
      `Test files: ${fileCounts}.`,
      `Tests: ${testCounts}. A file that never loaded has no test names.`,
      ...details,
      ...failures,
      ...suiteErrors,
    ],
    recap: `${files.size} files (${fileCounts}) | ${total} tests (${testCounts}) | ${suiteErrors.length} suite errors`,
  };

  function* fileStates() {
    for (const { row } of files.values()) yield row.state;
  }

  function* testStates() {
    for (const { row, tests } of files.values()) {
      let passed = 0;
      total += tests.size;
      for (const { state, file, test } of tests.values()) {
        if (state === "passed") ++passed;
        else failures.push(`${state}: ${file} > ${test}`);
        yield state;
      }
      const { state, file, heap, reason } = row;
      const memory = heap === undefined
        ? "heap unknown"
        : `heap peak ${mebibytes(heap.peak)}, kept ${mebibytes(heap.kept)}`;
      details.push(`${state}: ${file}, ${passed} of ${tests.size} tests passed, ${memory}`);
      if (reason && state === "failed")
        for (const cause of reason.split("\n"))
          suiteErrors.push(`Suite failure: ${file} > ${cause}`);
    }
  }
}
