import type { IUnitRow } from "./IUnitRow";

/** Write how many lines hold each verdict. */
export function countVerdicts(rows: readonly IUnitRow[]): string {
  return (["passed", "failed", "skipped", "not run"] as const)
    .map((state: IUnitRow["state"]): string => `${rows.filter((row: IUnitRow): boolean => row.state === state).length} ${state}`)
    .join(", ");
}
