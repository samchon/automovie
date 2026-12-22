import type { IUnitRow } from "./IUnitRow.ts";
import { mebibytes } from "./mebibytes.ts";

/**
 * Summarize a ledger: the count of each verdict, every file with its heap
 * use, and the name of every test that did not pass.
 */
export function describeUnits(rows: readonly IUnitRow[]): string[] {
  const files: Map<string, { row: IUnitRow; tests: Map<string, IUnitRow> }> = new Map();
  for (const row of rows) {
    let entry = files.get(row.file);
    if (entry === undefined) {
      entry = { row: { file: row.file, state: "not run" }, tests: new Map() };
      files.set(row.file, entry);
    }
    if (row.test === undefined) entry.row = row;
    else entry.tests.set(row.id ?? row.test, row);
  }
  const all = [...files.values()];
  const tests: IUnitRow[] = all.flatMap((entry): IUnitRow[] => [...entry.tests.values()]);
  return [
    `Test files: ${count(all.map((entry): IUnitRow => entry.row))}.`,
    `Tests: ${count(tests)}. A file that never loaded has no test names.`,
    ...all.map(({ row, tests: own }): string => {
      const passed: number = [...own.values()].filter(({ state }) => state === "passed").length;
      const heap: string = row.heap === undefined
        ? "heap unknown"
        : `heap peak ${mebibytes(row.heap.peak)}, kept ${mebibytes(row.heap.kept)}`;
      return `${row.state}: ${row.file}, ${passed} of ${own.size} tests passed, ${heap}`;
    }),
    ...tests
      .filter(({ state }) => state !== "passed")
      .map(({ state, file, test }): string => `${state}: ${file} > ${test}`),
  ];
}

function count(rows: readonly IUnitRow[]): string {
  return (["passed", "failed", "skipped", "not run"] as const)
    .map((state): string => `${rows.filter((row) => row.state === state).length} ${state}`)
    .join(", ");
}
