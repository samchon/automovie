import type { IMomentRow } from "./IMomentRow";
import type { IMomentState } from "./IMomentState";

/**
 * Moments that no chain of rows keeps at the floor or above it.
 *
 * All others follow a moment that is not below the floor by 0 seconds or more. Leaving
 * them out gives a network that falls apart into more blocks.
 *
 * @param rows Rows with their bounds as they gave way.
 * @param state Set 0 stands at decided seconds, and every other moment is alone.
 * @param never Which moments never come.
 * @param floor Second before which no moment to be found may lie.
 */
export function lateMoments(
  rows: readonly IMomentRow[],
  { set, shift }: IMomentState,
  never: readonly boolean[],
  floor: number,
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
    if (owner === 0 && shift[moment] >= floor) hold(moment);
  });
  never.forEach((gone: boolean, moment: number): void => {
    if (gone || set[moment] === 0 || held.has(moment)) return;
    late.push(moment);
    hold(moment);
  });
  return late;
}
