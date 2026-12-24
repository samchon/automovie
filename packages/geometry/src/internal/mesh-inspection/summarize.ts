import type { IAutoMovieMeshPiece } from "@automovie/interface";

import type { IMeshPieceEdge } from "./IMeshPieceEdge";
import type { IPieceTally } from "./IPieceTally";
import { orientableOf } from "./orientableOf";

/*
 * The record of one gathered piece.
 */
export function summarize(tally: IPieceTally): IAutoMovieMeshPiece {
  // Boundary loops are the components of the edges one triangle uses.
  const vertCount: number = tally.vertices.size;
  const loops: Int32Array = new Int32Array(vertCount);
  for (let i: number = 0; i < vertCount; ++i) loops[i] = i;
  const rimMark: Uint8Array = new Uint8Array(vertCount);
  let hasRim: boolean = false;
  let manifold: boolean = !tally.fanless;
  let consistentlyWound: boolean = true;
  const edges: readonly IMeshPieceEdge[] = tally.edges;
  for (let e: number = 0; e < edges.length; ++e) {
    const edge: IMeshPieceEdge = edges[e]!;
    const useCount: number = edge.uses.length;
    if (useCount > 2) manifold = false;
    if (useCount === 2) {
      if (edge.forward[0] === edge.forward[1]) consistentlyWound = false;
      continue;
    }
    if (useCount > 2) {
      let forwardCount: number = 0;
      for (let k: number = 0; k < useCount; ++k)
        if (edge.forward[k]) ++forwardCount;
      if (forwardCount * 2 !== useCount) consistentlyWound = false;
      continue;
    }
    if (useCount !== 1) continue;
    const low: number = tally.vertices.get(edge.low)!.local;
    const high: number = tally.vertices.get(edge.high)!.local;
    const ra: number = findLoopRoot(loops, low);
    const rb: number = findLoopRoot(loops, high);
    if (ra !== rb) loops[rb] = ra;
    rimMark[low] = 1;
    rimMark[high] = 1;
    hasRim = true;
  }
  let boundaryLoops: number = 0;
  if (hasRim) {
    const seenRoot: Uint8Array = new Uint8Array(vertCount);
    for (let v: number = 0; v < vertCount; ++v) {
      if (rimMark[v] === 0) continue;
      const root: number = findLoopRoot(loops, v);
      if (seenRoot[root] === 0) {
        seenRoot[root] = 1;
        ++boundaryLoops;
      }
    }
  }
  const euler: number = vertCount - edges.length + tally.triangles.length;
  const orientable: boolean | null = manifold ? orientableOf(tally) : null;
  return {
    firstTriangle: tally.firstTriangle,
    vertices: vertCount,
    edges: edges.length,
    faces: tally.triangles.length,
    boundaryLoops,
    euler,
    manifold,
    orientable,
    consistentlyWound,
    genus: orientable === true ? (2 - euler - boundaryLoops) / 2 : null,
  };
}

function findLoopRoot(parent: Int32Array, index: number): number {
  let root: number = index;
  while (parent[root] !== root) root = parent[root]!;
  let cur: number = index;
  while (parent[cur] !== root) {
    const next: number = parent[cur]!;
    parent[cur] = root;
    cur = next;
  }
  return root;
}
