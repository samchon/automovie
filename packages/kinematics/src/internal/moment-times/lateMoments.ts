import type { IMomentRow } from "./IMomentRow";

/**
 * Moments that no chain of rows keeps behind the begin of the staging.
 *
 * All others follow a moment that is not before the begin by 0 seconds or more. Leaving
 * them out gives a network that falls apart into more blocks.
 *
 * @param rows Rows with their bounds as they gave way.
 * @param set Set of each moment. Set 0 stands at stated seconds.
 * @param never Which moments never come.
 */
export function lateMoments(
  rows: readonly IMomentRow[],
  set: Int32Array,
  never: readonly boolean[],
): readonly number[] {
  const after: number[][] = never.map((): number[] => []);
  for (const { from, to, least, most } of rows) {
    if (least >= 0) after[from].push(to);
    if (most <= 0) after[to].push(from);
  }
  const held: Set<number> = new Set();
  const late: number[] = [];
  const hold = (start: number): void => {
    const open: number[] = [start];
    for (const moment of open) {
      if (held.has(moment)) continue;
      held.add(moment);
      open.push(...after[moment]);
    }
  };
  set.forEach((owner: number, moment: number): void => {
    if (owner === 0) hold(moment);
  });
  never.forEach((gone: boolean, moment: number): void => {
    if (gone || held.has(moment)) return;
    late.push(moment);
    hold(moment);
  });
  return late;
}
