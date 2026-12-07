import type { IHumanGroupContactWindow } from "./IHumanGroupContactWindow";
import { NO_EDGES } from "./NO_EDGES";

/**
 * Advance through successive phase windows in time order.
 *
 * Links open and close at their sorted endpoints, so each step touches only
 * the links whose endpoint it crosses: the endpoint sweep of bullet3 d3afe76,
 * src/BulletCollision/BroadphaseCollision/btAxisSweep3Internal.h,
 * `btAxisSweep3Internal::sortMinDown`, on the film clock instead of an axis.
 * Active links stay in declaration order so witnesses and refusals keep it.
 */
export function prepareGroupContactPhases<Link extends IHumanGroupContactWindow>(
  edges: readonly Link[],
): (start: number, end: number) => readonly Link[] {
  if (edges.length === 0) return () => NO_EDGES;
  if (edges.length === 1) {
    const edge: Link = edges[0]!;
    return (start, end) => edge.start <= start && end <= edge.end
      ? edges
      : NO_EDGES;
  }
  const openings: Map<number, Link[]> = new Map();
  const closings: Set<number> = new Set();
  for (const edge of edges) {
    const opened: Link[] = openings.get(edge.start) ?? [];
    if (opened.length === 0) openings.set(edge.start, opened);
    opened.push(edge);
    closings.add(edge.end);
  }
  let active: readonly Link[] = NO_EDGES;
  return (start) => {
    if (closings.has(start)) active = active.filter((edge) => start < edge.end);
    const opened: readonly Link[] | undefined = openings.get(start);
    if (opened !== undefined)
      active = [...active, ...opened].sort((a, b) => a.index - b.index);
    return active;
  };
}
