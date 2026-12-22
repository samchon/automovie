import type { ICaseStep } from "./ICaseStep.ts";
import type { IUnitRow } from "./IUnitRow.ts";

/** Whether the begun work has no verdict yet. */
export function isOpenCase(rows: readonly IUnitRow[], { file, id }: ICaseStep): boolean {
  const latest: IUnitRow | undefined = rows
    .filter((row) => row.file === file && row.id === id)
    .at(-1);
  return latest === undefined || latest.state === "not run";
}
