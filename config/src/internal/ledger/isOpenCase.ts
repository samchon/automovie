import type { ICaseStep } from "./ICaseStep";
import type { IUnitRow } from "./IUnitRow";

/** Whether the begun work has no verdict yet. */
export function isOpenCase(
  rows: readonly IUnitRow[],
  { file, id }: ICaseStep,
): boolean {
  const latest: IUnitRow | undefined = rows
    .filter((row: IUnitRow): boolean => row.file === file && row.id === id)
    .at(-1);
  return latest === undefined || latest.state === "not run";
}
