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
      const outgoing: readonly IRegionEdge[] = leaving.get(to.key)!;
      if (outgoing.length === 1) {
        edge = outgoing[0]!;
      } else {
        let best: IRegionEdge | undefined;
        for (let k: number = 0; k < outgoing.length; ++k) {
          const next: IRegionEdge = outgoing[k]!;
          if (!pending.has(next) && next !== first) continue;
          if (best === undefined || clockwiseFirst(to, from, next.to, best.to))
            best = next;
        }
        edge = best!;
      }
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
  const turnA: number = regionTurn(pivot, start, a);
  const turnB: number = regionTurn(pivot, start, b);
  const halfA: number = turnA < 0 ? 0 : turnA === 0 ? 1 : 2;
  const halfB: number = turnB < 0 ? 0 : turnB === 0 ? 1 : 2;
  return halfA === halfB
    ? regionTurn(pivot, a, b) < 0
    : halfA < halfB;
}
