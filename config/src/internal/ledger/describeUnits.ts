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
  const all: IFileVerdicts[] = [...files.values()];
  const tests: IUnitRow[] = all.flatMap((entry: IFileVerdicts): IUnitRow[] => [
    ...entry.tests.values(),
  ]);
  const fileCounts = countVerdicts(all.map((entry: IFileVerdicts): IUnitRow => entry.row));
  const testCounts = countVerdicts(tests);
  const suiteErrors = all.flatMap(({ row }: IFileVerdicts): string[] =>
    row.reason && row.state === "failed"
      ? row.reason.split("\n").map((cause) => `Suite failure: ${row.file} > ${cause}`)
      : [],
  );
  const lines = [
    `Test files: ${fileCounts}.`,
    `Tests: ${testCounts}. A file that never loaded has no test names.`,
    ...all.map(({ row, tests: own }: IFileVerdicts): string => {
      const passed: number = [...own.values()].filter((
        { state }: IUnitRow,
      ): boolean => state === "passed").length;
      const heap: string = row.heap === undefined
        ? "heap unknown"
        : `heap peak ${mebibytes(row.heap.peak)}, kept ${mebibytes(row.heap.kept)}`;
      return `${row.state}: ${row.file}, ${passed} of ${own.size} tests passed, ${heap}`;
    }),
    ...tests
      .filter(({ state }: IUnitRow): boolean => state !== "passed")
      .map(({ state, file, test }: IUnitRow): string => `${state}: ${file} > ${test}`),
    ...suiteErrors,
  ];
  return {
    lines,
    recap: `${all.length} files (${fileCounts}) | ${tests.length} tests (${testCounts}) | ${suiteErrors.length} suite errors`,
  };
}
