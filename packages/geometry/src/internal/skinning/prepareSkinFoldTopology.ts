import type { IAutoMovieMesh } from "@automovie/interface";

import type { ISkinFoldTopology } from "./ISkinFoldTopology";

/**
 * Precompute immutable rest seam groups and directed welded neighbors for a
 * mesh or local fold patch so ordinary and wider fold preparations reuse the
 * same topology without rescanning positions or triangle indices.
 */
export function prepareSkinFoldTopology(
  mesh: Pick<IAutoMovieMesh, "positions" | "indices">,
): ISkinFoldTopology {
  const positions: ArrayLike<number> = mesh.positions;
  const indices: ArrayLike<number> = mesh.indices ?? [];
  const vertexCount: number = positions.length / 3;
  const indexCount: number = indices.length;

  // Weld vertices with identical rest positions in input vertex order.
  const spots: number[] = [];
  const last: Map<number, number> = new Map();
  const before: number[] = [];
  const groupOf: Int32Array = new Int32Array(vertexCount);
  const groupCounts: number[] = [];
  for (let v: number = 0; v < vertexCount; ++v) {
    const px: number = positions[3 * v]!;
    const py: number = positions[3 * v + 1]!;
    const pz: number = positions[3 * v + 2]!;
    const sum: number = px + Math.E * py + Math.PI * pz;
    let found: number = -1;
    for (
      let at: number | undefined = last.get(sum);
      at !== undefined && at !== -1;
      at = before[at]
    ) {
      const one: number = spots[at]!;
      if (
        positions[3 * one] === px &&
        positions[3 * one + 1] === py &&
        positions[3 * one + 2] === pz
      ) {
        found = at;
        break;
      }
    }
    if (found < 0) {
      found = spots.length;
      spots.push(v);
      before.push(last.get(sum) ?? -1);
      last.set(sum, found);
      groupCounts.push(1);
    } else {
      groupCounts[found] = groupCounts[found]! + 1;
    }
    groupOf[v] = found;
  }

  const groupCount: number = spots.length;
  const groupOffsets: Int32Array = new Int32Array(groupCount + 1);
  for (let g: number = 0; g < groupCount; ++g)
    groupOffsets[g + 1] = groupOffsets[g]! + groupCounts[g]!;
  const groupVertices: Int32Array = new Int32Array(vertexCount);
  const groupCursor: Int32Array = groupOffsets.slice(0, groupCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const g: number = groupOf[v]!;
    const write: number = groupCursor[g]!;
    groupCursor[g] = write + 1;
    groupVertices[write] = v;
  }

  // Pass 1: count raw directed triangle corners per group.
  const rawCounts: Int32Array = new Int32Array(groupCount);
  for (let t: number = 0; t < indexCount; t += 3) {
    const ga: number = groupOf[indices[t]!]!;
    const gb: number = groupOf[indices[t + 1]!]!;
    const gc: number = groupOf[indices[t + 2]!]!;
    rawCounts[ga] = rawCounts[ga]! + 2;
    rawCounts[gb] = rawCounts[gb]! + 2;
    rawCounts[gc] = rawCounts[gc]! + 2;
  }
  const rawOffsets: Int32Array = new Int32Array(groupCount + 1);
  for (let g: number = 0; g < groupCount; ++g)
    rawOffsets[g + 1] = rawOffsets[g]! + rawCounts[g]!;
  const rawNeighbors: Int32Array = new Int32Array(rawOffsets[groupCount]!);
  const rawCursor: Int32Array = rawOffsets.slice(0, groupCount);

  // Pass 2: fill directed corners in exact triangle corner order (k+1)%3 then (k+2)%3.
  for (let t: number = 0; t < indexCount; t += 3) {
    const ga: number = groupOf[indices[t]!]!;
    const gb: number = groupOf[indices[t + 1]!]!;
    const gc: number = groupOf[indices[t + 2]!]!;
    let pa: number = rawCursor[ga]!;
    rawNeighbors[pa++] = gb;
    rawNeighbors[pa++] = gc;
    rawCursor[ga] = pa;
    let pb: number = rawCursor[gb]!;
    rawNeighbors[pb++] = gc;
    rawNeighbors[pb++] = ga;
    rawCursor[gb] = pb;
    let pc: number = rawCursor[gc]!;
    rawNeighbors[pc++] = ga;
    rawNeighbors[pc++] = gb;
    rawCursor[gc] = pc;
  }

  // Pass 3: deduplicate in-place preserving exact first-seen neighbor order.
  const seen: Int32Array = new Int32Array(groupCount).fill(-1);
  const neighborOffsets: Int32Array = new Int32Array(groupCount + 1);
  let write: number = 0;
  for (let g: number = 0; g < groupCount; ++g) {
    neighborOffsets[g] = write;
    const end: number = rawOffsets[g + 1]!;
    for (let k: number = rawOffsets[g]!; k < end; ++k) {
      const nb: number = rawNeighbors[k]!;
      if (seen[nb] === g) continue;
      seen[nb] = g;
      rawNeighbors[write++] = nb;
    }
  }
  neighborOffsets[groupCount] = write;

  return {
    vertexCount,
    indexCount,
    groupOf,
    groupOffsets,
    groupVertices,
    neighborOffsets,
    neighbors: rawNeighbors.subarray(0, write),
  };
}
