import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Advance through successive phase windows in time order. */
export function prepareGroupContactPhases<Link extends IIndexedContactWindow>(
  edges: readonly Link[],
): (start: number, end: number) => readonly Link[] {
  if (edges.length === 0) return () => NO_EDGES;
  if (edges.length === 1) {
    const edge: Link = edges[0]!;
    return (start, end) => edge.start <= start && end <= edge.end ? edges : NO_EDGES;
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

interface IIndexedContactWindow extends IAutoMovieMotionInterval {
  index: number;
}

const NO_EDGES: readonly never[] = [];
