import type { IRegionContactPocket } from "./IRegionContactPocket";
import type { IRegionContactTopology } from "./IRegionContactTopology";

/**
 * Flood one region's pocket of vertices on the wrong side of an opposing region
 * from the crossing seeds, reusing the caller's visited stamp table.
 */
export function floodRegionPocket(
  topology: Pick<
    IRegionContactTopology,
    "indices" | "vertexRegions" | "representatives" | "regionalCopies" | "offsets" | "corners"
  >,
  inner: number,
  seeds: readonly number[],
  reach: (v: number) => number | null,
  seen: Int32Array,
  generation: { stamp: number },
  neighborCache?: Map<number, Map<number, Int32Array>>,
): IRegionContactPocket | null {
  if (seeds.length === 0) return null;
  const {
    indices,
    vertexRegions,
    representatives,
    regionalCopies,
    offsets,
    corners,
  } = topology;
  let stamp: number;
  if (generation.stamp === 0x7fffffff) {
    seen.fill(0);
    stamp = 1;
  } else {
    stamp = generation.stamp + 1;
  }
  generation.stamp = stamp;
  let depth: number = 0;
  let vertex: number = -1;
  const pending: number[] = [];

  // A seam can have copies in distinct regions. Walk a physical point's
  // whole fan, but use the inner region's first copy in every traversal.
  function enqueue(v: number): void {
    const r: number = representatives[v]!;
    if (seen[r] === stamp) return;
    seen[r] = stamp;
    pending.push(
      vertexRegions[r] === inner ? r : regionalCopies.get(r)!.get(inner)!,
    );
  }

  let innerNeighbors: Map<number, Int32Array> | undefined;
  if (neighborCache !== undefined) {
    innerNeighbors = neighborCache.get(inner);
    if (innerNeighbors === undefined) {
      innerNeighbors = new Map();
      neighborCache.set(inner, innerNeighbors);
    }
  }

  for (const seed of seeds) enqueue(seed);
  while (pending.length > 0) {
    const v: number = pending.pop()!;
    const reached: number | null = reach(v);
    if (reached === null) continue;
    if (reached > depth || (reached === depth && v < vertex)) {
      vertex = v;
      depth = reached;
    }
    const r: number = representatives[v]!;
    if (innerNeighbors !== undefined) {
      let adj: Int32Array | undefined = innerNeighbors.get(r);
      if (adj === undefined) {
        // Deduplicate inner-region neighbour representatives in first-encounter order.
        const list: number[] = [];
        const added: Set<number> = new Set([r]);
        for (let at: number = offsets[r]!; at < offsets[r + 1]!; ++at) {
          const corner: number = corners[at]!;
          const slot: number = corner % 3;
          for (let step: number = 1; step <= 2; ++step) {
            const next: number = indices[corner - slot + ((slot + step) % 3)]!;
            if (vertexRegions[next] !== inner) continue;
            const nr: number = representatives[next]!;
            if (added.has(nr)) continue;
            added.add(nr);
            list.push(
              vertexRegions[nr] === inner ? nr : regionalCopies.get(nr)!.get(inner)!,
            );
          }
        }
        adj = Int32Array.from(list);
        innerNeighbors.set(r, adj);
      }
      for (let i: number = 0; i < adj.length; ++i) {
        const copy: number = adj[i]!;
        const nr: number = representatives[copy]!;
        if (seen[nr] === stamp) continue;
        seen[nr] = stamp;
        pending.push(copy);
      }
    } else {
      for (let at: number = offsets[r]!; at < offsets[r + 1]!; ++at) {
        const corner: number = corners[at]!;
        const slot: number = corner % 3;
        for (let step: number = 1; step <= 2; ++step) {
          const next: number = indices[corner - slot + ((slot + step) % 3)]!;
          if (vertexRegions[next] === inner) enqueue(next);
        }
      }
    }
  }
  return vertex === -1 ? null : { vertex, depth };
}
