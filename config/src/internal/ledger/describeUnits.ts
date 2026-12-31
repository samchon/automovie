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
  const diagnostics = new Map<string, number>();
  let total = 0;
  const suites = countVerdicts();
  const cases = countVerdicts();
  for (const { row, tests } of files.values()) {
    let passed = 0;
    total += tests.size;
    for (const { state, file, test } of tests.values()) {
      if (state === "passed") ++passed;
      else failures.push(`${state}: ${file} > ${test}`);
      cases.add(state);
    }
    const { state, file, heap, reason } = row;
    suites.add(state);
    const memory = heap === undefined
      ? "heap unknown"
      : `heap peak ${mebibytes(heap.peak)}, kept ${mebibytes(heap.kept)}`;
    details.push(`${state}: ${file}, ${passed} of ${tests.size} tests passed, ${memory}`);
    if (reason && state === "failed") {
      for (const cause of reason.split(/\r?\n/u)) {
        const key = diagnosticKey(cause);
        const previous = key === undefined ? undefined : diagnostics.get(key);
        if (previous === undefined) {
          if (key !== undefined) diagnostics.set(key, suiteErrors.length);
          suiteErrors.push(`Suite failure: ${file} > ${cause}`);
        } else {
          // Keep attribution for every affected suite, including a different
          // message at the same source position.
          suiteErrors[previous] += `\n  Also in ${file} > ${cause}`;
        }
      }
    }
  }
  const fileCounts = suites.summary();
  const testCounts = cases.summary();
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
}

/** Match TypeScript's plain and pretty locations, retaining the lint rule. */
function diagnosticKey(line: string): string | undefined {
  const match = /^(.+?)(?:\((\d+),(\d+)\)|:(\d+):(\d+))\s*[:-]?\s*error (TS\d+):\s*(?:\[([^\]]+)\])?/u.exec(line);
  if (!match) return;
  const [, file, row, column, prettyRow, prettyColumn, code, rule] = match;
  return JSON.stringify([
    file!.replaceAll("\\", "/").replace(/^\.\//u, ""),
    row ?? prettyRow, column ?? prettyColumn, code, rule,
  ]);
}
