import type { ICaseStep } from "./ICaseStep";
import type { IUnitRow } from "./IUnitRow";
import { isOpenCase } from "./isOpenCase.ts";

/**
 * Give a verdict to the work that a stopped or dead worker left open.
 *
 * An open test takes it alone, and its file fails once no other test of
 * the file is left to run. Work of the file itself, such as loading it, fails
 * the file, and the tests it still had stay not run.
 *
 * @param rows Every verdict so far, a later one replacing an earlier.
 * @param step The last work begun, if any.
 * @param reason Why it did not end by itself.
 * @param state `not finished` for work stopped at its limit, `failed` for work
 * whose worker died.
 * @returns The verdicts to add, none when the last work had ended.
 */
export function settleCases(
  rows: readonly IUnitRow[],
  step: ICaseStep | undefined,
  reason: string,
  state: "failed" | "not finished",
): IUnitRow[] {
  if (step === undefined || !isOpenCase(rows, step)) return [];
  const { file, id, test }: ICaseStep = step;
  if (id === undefined) return [{ file, state, reason }];
  const latest: Map<string, IUnitRow> = new Map(
    rows
      .filter((row: IUnitRow): boolean => row.file === file && row.id !== undefined && row.id !== id)
      .map((row: IUnitRow): [string, IUnitRow] => [row.id!, row]),
  );
  const left: boolean = [...latest.values()].some(
    ({ state }: IUnitRow): boolean => state === "not run",
  );
  return [
    { file, id, test, state, reason },
    ...(left ? [] : [{ file, state: "failed" } as const]),
  ];
}
