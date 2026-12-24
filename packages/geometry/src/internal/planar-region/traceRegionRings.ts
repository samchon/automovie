import type { IRegionEdge } from "./IRegionEdge";
import type { IRegionPoint } from "./IRegionPoint";
import { regionTurn } from "./regionTurn";

/**
 * Walk boundary edges into rings with the region on their left.
 *
 * Where several rings meet in one corner, the walk leaves along the first edge
 * clockwise from the one it came by. That edge bounds the same wedge of the
 * region, so two parts that only touch in a corner stay two rings.
 */
export function traceRegionRings(
  edges: readonly IRegionEdge[],
): IRegionPoint[][] {
  const leaving: Map<string, IRegionEdge[]> = new Map();
  for (const edge of edges) {
    const known: IRegionEdge[] | undefined = leaving.get(edge.from.key);
    if (known === undefined) leaving.set(edge.from.key, [edge]);
    else known.push(edge);
  }
  const pending: Set<IRegionEdge> = new Set(edges);
  const rings: IRegionPoint[][] = [];
  for (const first of pending) {
    const ring: IRegionPoint[] = [];
    let edge: IRegionEdge = first;
    do {
      pending.delete(edge);
      ring.push(edge.from);
      const { from, to }: IRegionEdge = edge;
      edge = leaving
        .get(to.key)!
        .filter((next: IRegionEdge): boolean => pending.has(next) || next === first)
        .reduce((best: IRegionEdge, next: IRegionEdge): IRegionEdge =>
          clockwiseFirst(to, from, next.to, best.to) ? next : best,
        );
    } while (edge !== first);
    rings.push(ring);
  }
  return rings;
}

/** Whether turning clockwise about `pivot` from `start` meets `a` before `b`. */
function clockwiseFirst(
  pivot: IRegionPoint,
  start: IRegionPoint,
  a: IRegionPoint,
  b: IRegionPoint,
): boolean {
  const right = (point: IRegionPoint): boolean =>
    regionTurn(pivot, start, point) < 0;
  // The first half turn ends straight opposite the start.
  const half = (point: IRegionPoint): number => {
    const turn: number = regionTurn(pivot, start, point);
    return turn < 0 ? 0 : turn === 0 ? 1 : 2;
  };
  return right(a) === right(b) && half(a) === half(b)
    ? regionTurn(pivot, a, b) < 0
    : half(a) < half(b);
}
