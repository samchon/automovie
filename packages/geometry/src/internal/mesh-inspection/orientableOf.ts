import type { IMeshPieceEdge } from "./IMeshPieceEdge";
import type { IPieceTally } from "./IPieceTally";

/*
 * Whether a manifold piece's triangles can be flipped so every two-triangle
 * edge is traversed oppositely: a breadth-first two-colouring in which a
 * triangle keeps its neighbour's flip across an edge they traverse oppositely
 * and takes the other flip across one they traverse alike.
 */
export function orientableOf(tally: IPieceTally): boolean {
  const edges: readonly IMeshPieceEdge[] = tally.edges;
  let maxTri: number = tally.firstTriangle;
  let pairCount: number = 0;
  for (let e: number = 0; e < edges.length; ++e) {
    const edge: IMeshPieceEdge = edges[e]!;
    if (edge.uses.length !== 2) continue;
    ++pairCount;
    const u0: number = edge.uses[0]!;
    const u1: number = edge.uses[1]!;
    if (u0 > maxTri) maxTri = u0;
    if (u1 > maxTri) maxTri = u1;
  }
  if (pairCount === 0) return true;

  const span: number = maxTri + 1;
  if (span <= Math.max(256, pairCount * 4)) {
    const offsets: Int32Array = new Int32Array(span + 1);
    for (let e: number = 0; e < edges.length; ++e) {
      const edge: IMeshPieceEdge = edges[e]!;
      if (edge.uses.length !== 2) continue;
      const u0: number = edge.uses[0]!;
      const u1: number = edge.uses[1]!;
      offsets[u0 + 1] = offsets[u0 + 1]! + 1;
      offsets[u1 + 1] = offsets[u1 + 1]! + 1;
    }
    for (let i: number = 0; i < span; ++i)
      offsets[i + 1] = offsets[i + 1]! + offsets[i]!;
    const totalLinks: number = offsets[span]!;
    const cursor: Int32Array = offsets.slice(0, span);
    const adjOther: Int32Array = new Int32Array(totalLinks);
    const adjAlike: Uint8Array = new Uint8Array(totalLinks);
    for (let e: number = 0; e < edges.length; ++e) {
      const edge: IMeshPieceEdge = edges[e]!;
      if (edge.uses.length !== 2) continue;
      const u0: number = edge.uses[0]!;
      const u1: number = edge.uses[1]!;
      const alike: number = edge.forward[0] === edge.forward[1] ? 1 : 0;
      const s0: number = cursor[u0]!;
      cursor[u0] = s0 + 1;
      adjOther[s0] = u1;
      adjAlike[s0] = alike;
      const s1: number = cursor[u1]!;
      cursor[u1] = s1 + 1;
      adjOther[s1] = u0;
      adjAlike[s1] = alike;
    }
    const flip: Int8Array = new Int8Array(span).fill(-1);
    const queue: Int32Array = new Int32Array(span);
    flip[tally.firstTriangle] = 0;
    queue[0] = tally.firstTriangle;
    let tail: number = 1;
    for (let head: number = 0; head < tail; ++head) {
      const triangle: number = queue[head]!;
      const flipped: number = flip[triangle]!;
      const start: number = offsets[triangle]!;
      const end: number = offsets[triangle + 1]!;
      for (let k: number = start; k < end; ++k) {
        const other: number = adjOther[k]!;
        const wanted: number = flipped ^ adjAlike[k]!;
        const known: number = flip[other]!;
        if (known === -1) {
          flip[other] = wanted;
          queue[tail++] = other;
        } else if (known !== wanted) return false;
      }
    }
    return true;
  }

  // Sparse triangle-id fallback (preserves O(pairCount) memory).
  const idMap: Map<number, number> = new Map<number, number>();
  function compactId(triangle: number): number {
    let id: number | undefined = idMap.get(triangle);
    if (id === undefined) {
      id = idMap.size;
      idMap.set(triangle, id);
    }
    return id;
  }
  const startId: number = compactId(tally.firstTriangle);
  const src0: Int32Array = new Int32Array(pairCount);
  const src1: Int32Array = new Int32Array(pairCount);
  const srcAlike: Uint8Array = new Uint8Array(pairCount);
  let p: number = 0;
  for (let e: number = 0; e < edges.length; ++e) {
    const edge: IMeshPieceEdge = edges[e]!;
    if (edge.uses.length !== 2) continue;
    src0[p] = compactId(edge.uses[0]!);
    src1[p] = compactId(edge.uses[1]!);
    srcAlike[p] = edge.forward[0] === edge.forward[1] ? 1 : 0;
    ++p;
  }
  const nodeCount: number = idMap.size;
  const offsets: Int32Array = new Int32Array(nodeCount + 1);
  for (let i: number = 0; i < pairCount; ++i) {
    offsets[src0[i]! + 1] = offsets[src0[i]! + 1]! + 1;
    offsets[src1[i]! + 1] = offsets[src1[i]! + 1]! + 1;
  }
  for (let i: number = 0; i < nodeCount; ++i)
    offsets[i + 1] = offsets[i + 1]! + offsets[i]!;
  const cursor: Int32Array = offsets.slice(0, nodeCount);
  const adjOther: Int32Array = new Int32Array(pairCount * 2);
  const adjAlike: Uint8Array = new Uint8Array(pairCount * 2);
  for (let i: number = 0; i < pairCount; ++i) {
    const a: number = src0[i]!;
    const b: number = src1[i]!;
    const alike: number = srcAlike[i]!;
    const sa: number = cursor[a]!;
    cursor[a] = sa + 1;
    adjOther[sa] = b;
    adjAlike[sa] = alike;
    const sb: number = cursor[b]!;
    cursor[b] = sb + 1;
    adjOther[sb] = a;
    adjAlike[sb] = alike;
  }
  const flip: Int8Array = new Int8Array(nodeCount).fill(-1);
  const queue: Int32Array = new Int32Array(nodeCount);
  flip[startId] = 0;
  queue[0] = startId;
  let tail: number = 1;
  for (let head: number = 0; head < tail; ++head) {
    const u: number = queue[head]!;
    const flipped: number = flip[u]!;
    const start: number = offsets[u]!;
    const end: number = offsets[u + 1]!;
    for (let k: number = start; k < end; ++k) {
      const other: number = adjOther[k]!;
      const wanted: number = flipped ^ adjAlike[k]!;
      const known: number = flip[other]!;
      if (known === -1) {
        flip[other] = wanted;
        queue[tail++] = other;
      } else if (known !== wanted) return false;
    }
  }
  return true;
}
