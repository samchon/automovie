import type { IPairRules } from "../staging-reporting/IPairRules";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";
import { containsUnit } from "../staging-reporting/containsUnit";

/**
 * Without a shared gap, touches can only modify a rig rule. Index those rules
 * and non-passage meetings in both directions. The full law decides precedence.
 * Each side shares one list, so even two large groups need no table of their product.
 */
export function indexMeetings(
  units: readonly ISolidUnit[],
  meetings: IPairRules["meetings"],
  rigPairs?: (append: (from: number[], to: number[]) => void) => void,
): (unit: number) => readonly number[] {
  const rows: Map<number, number[][]> = new Map<number, number[][]>();
  function append(from: number[], to: number[]): void {
    if (to.length === 0) return;
    for (const index of from) {
      const lists: number[][] | undefined = rows.get(index);
      if (lists === undefined) rows.set(index, [to]);
      else lists.push(to);
    }
  }
  rigPairs?.(append);
  for (const { a, b, bodiesA, bodiesB, law } of meetings) {
    if (law.type === "pass") continue;
    const first: number[] = [];
    const second: number[] = [];
    for (let index: number = 0; index < units.length; ++index) {
      const unit: ISolidUnit = units[index]!;
      if (containsUnit(a, bodiesA, unit)) first.push(index);
      if (containsUnit(b, bodiesB, unit)) second.push(index);
    }
    append(first, second);
    append(second, first);
  }
  return (unit: number): readonly number[] => {
    const lists: number[][] | undefined = rows.get(unit);
    if (lists === undefined) return [];
    if (lists.length === 1) return lists[0]!;
    return [...new Set(lists.flat())].sort(
      (a: number, b: number): number => a - b,
    );
  };
}
