import type { IUnitRow } from "./IUnitRow";

/** Count verdicts as their detail lines are written. */
export function countVerdicts() {
  const counts: Record<IUnitRow["state"], number> = {
    passed: 0,
    failed: 0,
    "not finished": 0,
    skipped: 0,
    "not run": 0,
  };
  return {
    add(state: IUnitRow["state"]): void {
      ++counts[state];
    },
    summary(): string {
      return Object.entries(counts)
        .map(([state, count]) => `${count} ${state}`)
        .join(", ");
    },
  };
}
