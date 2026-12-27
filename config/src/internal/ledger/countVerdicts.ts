import type { IUnitRow } from "./IUnitRow";

/** Write how many lines hold each verdict. */
export function countVerdicts(rows: readonly IUnitRow[]): string {
  const counts: Record<IUnitRow["state"], number> = {
    passed: 0,
    failed: 0,
    "not finished": 0,
    skipped: 0,
    "not run": 0,
  };
  for (const { state } of rows) ++counts[state];
  return Object.entries(counts)
    .map(([state, count]) => `${count} ${state}`)
    .join(", ");
}
