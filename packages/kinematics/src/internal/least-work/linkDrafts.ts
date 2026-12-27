import type { ISpanDraft } from "./ISpanDraft";
import { meetsTime } from "./meetsTime";

/**
 * Find a spanning forest of the overlaps on each open unknown. Only the furthest
 * end seen so far can be needed to join the next interval. At a common second a
 * point comes first and connects both sides, even when the two stretches merely abut.
 */
export function linkDrafts(
  drafts: readonly ISpanDraft[],
  apart: ReadonlySet<ISpanDraft>,
): [number, number][] {
  if (drafts.length < 2) return [];
  const lists: Map<number, number[]> = new Map();
  drafts.forEach(({ open }, index) => {
    for (const unknown of open.unknowns) {
      const list = lists.get(unknown);
      if (list === undefined) lists.set(unknown, [index]);
      else list.push(index);
    }
  });
  const edges: [number, number][] = [];
  for (const list of lists.values()) {
    if (list.length < 2 || list.every((index) => apart.has(drafts[index]!)))
      continue;
    list.sort((a, b) => {
      const one = drafts[a]!.interval;
      const other = drafts[b]!.interval;
      return one.start - other.start || one.end - other.end;
    });
    let furthest: number = list[0]!;
    for (let at: number = 1; at < list.length; ++at) {
      const next = list[at]!;
      const first = drafts[furthest]!;
      const second = drafts[next]!;
      if (
        (!apart.has(first) ||
        !apart.has(second)) &&
        meetsTime(first.interval, second.interval)
      )
        edges.push([Math.min(furthest, next), Math.max(furthest, next)]);
      if (second.interval.end >= first.interval.end) furthest = next;
    }
  }
  return edges;
}
