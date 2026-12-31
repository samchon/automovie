import type { IAutoMovieMesh, IAutoMovieMeshPiece } from "@automovie/interface";

import type { IWeldMeshCornersResult } from "../mesh-topology/IWeldMeshCornersResult";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";

/**
 * Count the pieces that shared edges join, with the Euler number, the rims, the sides and the genus of each.
 *
 * The rim of a manifold piece that is wound one way has one next vertex at each vertex, so its cycles are walked
 * without any position, and a deformed mesh keeps them.
 *
 * @reference [PositionBasedDynamics](https://github.com/InteractiveComputerGraphics/PositionBasedDynamics): building face neighbors on an indexed face mesh
 * @reference [Geometry Central](https://geometry-central.net/surface/surface_mesh/boundaries/): boundary loop traversal
 */
export function measureMeshPieces(
  mesh: IAutoMovieMesh,
  includeBoundaryCycles: boolean = false,
  welded?: IWeldMeshCornersResult | "exact-position",
): IAutoMovieMeshPiece[] {
  const { indices, corners, identities }: IWeldMeshCornersResult =
    typeof welded === "object"
      ? welded
      : weldMeshCorners(mesh, "mesh topology", welded);
  const triangles: number = indices.length / 3;
  if (triangles === 0) return [];

  // Triangles joined through an edge are one piece. Corner slots, three per
  // triangle, joined through an edge at their vertex are one fan of it.
  const piece: Int32Array = new Int32Array(triangles);
  for (let i: number = 0; i < triangles; ++i) piece[i] = i;
  const fan: Int32Array = new Int32Array(triangles * 3);
  for (let i: number = 0; i < fan.length; ++i) fan[i] = i;

  // Every undirected edge in ordinal order, indexed by a flat open-addressing
  // Int32Array hash table keyed by (low, high) welded vertex identities.
  let edgeCap: number = Math.max(16, Math.min(indices.length, identities * 3));
  let edgeLow: Int32Array = new Int32Array(edgeCap);
  let edgeHigh: Int32Array = new Int32Array(edgeCap);
  let edgeTri0: Int32Array = new Int32Array(edgeCap);
  let edgeTri1: Int32Array = new Int32Array(edgeCap);
  let edgeSlotLow0: Int32Array = new Int32Array(edgeCap);
  let edgeSlotHigh0: Int32Array = new Int32Array(edgeCap);
  let edgeUseCount: Int32Array = new Int32Array(edgeCap);
  let edgeForwardCount: Int32Array = new Int32Array(edgeCap);
  let tableCap: number = 32;
  while (tableCap < edgeCap * 2) tableCap *= 2;
  let tableMask: number = tableCap - 1;
  let slots: Int32Array = new Int32Array(tableCap).fill(-1);
  let edgeCount: number = 0;

  function rehash(): void {
    tableCap *= 2;
    tableMask = tableCap - 1;
    slots = new Int32Array(tableCap).fill(-1);
    for (let e: number = 0; e < edgeCount; ++e) {
      let slot: number =
        (Math.imul(edgeLow[e]!, 2654435761) ^
          Math.imul(edgeHigh[e]!, 2246822519)) &
        tableMask;
      while (slots[slot] !== -1) slot = (slot + 1) & tableMask;
      slots[slot] = e;
    }
  }

  function growEdges(): void {
    edgeCap *= 2;
    const grow = (src: Int32Array): Int32Array => {
      const dst: Int32Array = new Int32Array(edgeCap);
      dst.set(src);
      return dst;
    };
    edgeLow = grow(edgeLow);
    edgeHigh = grow(edgeHigh);
    edgeTri0 = grow(edgeTri0);
    edgeTri1 = grow(edgeTri1);
    edgeSlotLow0 = grow(edgeSlotLow0);
    edgeSlotHigh0 = grow(edgeSlotHigh0);
    edgeUseCount = grow(edgeUseCount);
    edgeForwardCount = grow(edgeForwardCount);
  }

  function addEdge(
    from: number,
    to: number,
    slotFrom: number,
    slotTo: number,
    triangle: number,
  ): void {
    const isForward: boolean = from < to;
    const low: number = isForward ? from : to;
    const high: number = isForward ? to : from;
    const slotLow: number = isForward ? slotFrom : slotTo;
    const slotHigh: number = isForward ? slotTo : slotFrom;
    let slot: number =
      (Math.imul(low, 2654435761) ^ Math.imul(high, 2246822519)) & tableMask;
    for (;;) {
      const e: number = slots[slot]!;
      if (e === -1) break;
      if (edgeLow[e] === low && edgeHigh[e] === high) {
        const prevCount: number = edgeUseCount[e]!;
        if (prevCount === 1) edgeTri1[e] = triangle;
        edgeUseCount[e] = prevCount + 1;
        if (isForward) edgeForwardCount[e] = edgeForwardCount[e]! + 1;
        joinRoots(piece, edgeTri0[e]!, triangle);
        joinRoots(fan, edgeSlotLow0[e]!, slotLow);
        joinRoots(fan, edgeSlotHigh0[e]!, slotHigh);
        return;
      }
      slot = (slot + 1) & tableMask;
    }
    if (edgeCount === edgeCap) growEdges();
    const e: number = edgeCount++;
    edgeLow[e] = low;
    edgeHigh[e] = high;
    edgeTri0[e] = triangle;
    edgeTri1[e] = -1;
    edgeSlotLow0[e] = slotLow;
    edgeSlotHigh0[e] = slotHigh;
    edgeUseCount[e] = 1;
    edgeForwardCount[e] = isForward ? 1 : 0;
    slots[slot] = e;
    if (edgeCount * 2 >= tableCap) rehash();
  }

  for (let triangle: number = 0; triangle < triangles; ++triangle) {
    const base: number = triangle * 3;
    const c0: number = corners[base]!;
    if (c0 < 0) continue;
    const c1: number = corners[base + 1]!;
    const c2: number = corners[base + 2]!;
    addEdge(c0, c1, base, base + 1, triangle);
    addEdge(c1, c2, base + 1, base + 2, triangle);
    addEdge(c2, c0, base + 2, base, triangle);
  }

  // Group non-degenerate triangles and edges into pieces in first-triangle order.
  const order: Int32Array = new Int32Array(triangles).fill(-1);
  const pieceFirstTri: number[] = [];
  const pieceTriCount: number[] = [];
  const pieceTriHead: number[] = [];
  const pieceTriTail: number[] = [];
  const pieceEdgeHead: number[] = [];
  const pieceEdgeTail: number[] = [];
  const nextPieceTri: Int32Array = new Int32Array(triangles).fill(-1);
  for (let triangle: number = 0; triangle < triangles; ++triangle) {
    const base: number = triangle * 3;
    if (corners[base]! < 0) continue;
    const root: number = findRoot(piece, triangle);
    let p: number = order[root]!;
    if (p === -1) {
      p = pieceFirstTri.length;
      order[root] = p;
      pieceFirstTri.push(triangle);
      pieceTriCount.push(1);
      pieceTriHead.push(triangle);
      pieceTriTail.push(triangle);
      pieceEdgeHead.push(-1);
      pieceEdgeTail.push(-1);
    } else {
      pieceTriCount[p] = pieceTriCount[p]! + 1;
      nextPieceTri[pieceTriTail[p]!] = triangle;
      pieceTriTail[p] = triangle;
    }
  }
  const pieceCount: number = pieceFirstTri.length;
  if (pieceCount === 0) return [];

  const nextPieceEdge: Int32Array = new Int32Array(edgeCount).fill(-1);
  for (let e: number = 0; e < edgeCount; ++e) {
    const p: number = order[findRoot(piece, edgeTri0[e]!)]!;
    const tail: number = pieceEdgeTail[p]!;
    if (tail === -1) {
      pieceEdgeHead[p] = e;
      pieceEdgeTail[p] = e;
    } else {
      nextPieceEdge[tail] = e;
      pieceEdgeTail[p] = e;
    }
  }

  // Shared call-local scratch arrays stamped by piece index p.
  const vertStamp: Int32Array = new Int32Array(identities).fill(-1);
  const vertLocal: Int32Array = new Int32Array(identities);
  const vertFan: Int32Array = new Int32Array(identities);
  const loops: Int32Array = new Int32Array(identities);
  const rimStamp: Int32Array = new Int32Array(identities).fill(-1);
  const rootStamp: Int32Array = new Int32Array(identities).fill(-1);

  // Lazily allocated orientability BFS buffers (at most 3 two-triangle edges
  // per triangle in any manifold piece; triangles are disjoint across pieces).
  let adjOther: Int32Array | null = null;
  let adjAlike: Uint8Array | null = null;
  let adjDeg: Uint8Array | null = null;
  let flip: Int8Array | null = null;
  let queue: Int32Array | null = null;

  const outEdge: Int32Array | null =
    includeBoundaryCycles === true ? new Int32Array(identities).fill(-1) : null;

  const result: IAutoMovieMeshPiece[] = new Array<IAutoMovieMeshPiece>(
    pieceCount,
  );
  for (let p: number = 0; p < pieceCount; ++p) {
    let vertCount: number = 0;
    let fanless: boolean = false;
    for (
      let triangle: number = pieceTriHead[p]!;
      triangle !== -1;
      triangle = nextPieceTri[triangle]!
    ) {
      const base: number = triangle * 3;
      for (let corner: number = 0; corner < 3; ++corner) {
        const vertex: number = corners[base + corner]!;
        const fRoot: number = findRoot(fan, base + corner);
        if (vertStamp[vertex] !== p) {
          vertStamp[vertex] = p;
          const local: number = vertCount++;
          vertLocal[vertex] = local;
          vertFan[vertex] = fRoot;
          loops[local] = local;
        } else if (vertFan[vertex] !== fRoot) {
          fanless = true;
        }
      }
    }

    let pieceEdgeCount: number = 0;
    let pairCount: number = 0;
    let hasRim: boolean = false;
    let manifold: boolean = !fanless;
    let consistentlyWound: boolean = true;
    for (
      let e: number = pieceEdgeHead[p]!;
      e !== -1;
      e = nextPieceEdge[e]!
    ) {
      ++pieceEdgeCount;
      const useCount: number = edgeUseCount[e]!;
      if (useCount === 2) {
        ++pairCount;
        if (edgeForwardCount[e] !== 1) consistentlyWound = false;
        continue;
      }
      if (useCount > 2) {
        manifold = false;
        if (edgeForwardCount[e]! * 2 !== useCount) consistentlyWound = false;
        continue;
      }
      if (useCount !== 1) continue;
      const low: number = vertLocal[edgeLow[e]!]!;
      const high: number = vertLocal[edgeHigh[e]!]!;
      const ra: number = findRoot(loops, low);
      const rb: number = findRoot(loops, high);
      if (ra !== rb) loops[rb] = ra;
      rimStamp[low] = p;
      rimStamp[high] = p;
      hasRim = true;
    }

    let boundaryLoops: number = 0;
    if (hasRim) {
      for (let v: number = 0; v < vertCount; ++v) {
        if (rimStamp[v] !== p) continue;
        const root: number = findRoot(loops, v);
        if (rootStamp[root] !== p) {
          rootStamp[root] = p;
          ++boundaryLoops;
        }
      }
    }

    let orientable: boolean | null = null;
    if (manifold) {
      if (pairCount === 0) {
        orientable = true;
      } else {
        if (adjOther === null) {
          adjOther = new Int32Array(triangles * 3);
          adjAlike = new Uint8Array(triangles * 3);
          adjDeg = new Uint8Array(triangles);
          flip = new Int8Array(triangles).fill(-1);
          queue = new Int32Array(triangles);
        }
        const ao: Int32Array = adjOther;
        const aa: Uint8Array = adjAlike!;
        const ad: Uint8Array = adjDeg!;
        const fl: Int8Array = flip!;
        const qu: Int32Array = queue!;
        for (
          let e: number = pieceEdgeHead[p]!;
          e !== -1;
          e = nextPieceEdge[e]!
        ) {
          if (edgeUseCount[e] !== 2) continue;
          const u0: number = edgeTri0[e]!;
          const u1: number = edgeTri1[e]!;
          const alike: number = edgeForwardCount[e] === 1 ? 0 : 1;
          const d0: number = ad[u0]!;
          ad[u0] = d0 + 1;
          ao[u0 * 3 + d0] = u1;
          aa[u0 * 3 + d0] = alike;
          const d1: number = ad[u1]!;
          ad[u1] = d1 + 1;
          ao[u1 * 3 + d1] = u0;
          aa[u1 * 3 + d1] = alike;
        }
        const startTri: number = pieceFirstTri[p]!;
        fl[startTri] = 0;
        qu[0] = startTri;
        let tail: number = 1;
        let ok: boolean = true;
        for (let head: number = 0; head < tail && ok; ++head) {
          const tri: number = qu[head]!;
          const flipped: number = fl[tri]!;
          const base: number = tri * 3;
          const deg: number = ad[tri]!;
          for (let k: number = 0; k < deg; ++k) {
            const other: number = ao[base + k]!;
            const wanted: number = flipped ^ aa[base + k]!;
            const known: number = fl[other]!;
            if (known === -1) {
              fl[other] = wanted;
              qu[tail++] = other;
            } else if (known !== wanted) {
              ok = false;
              break;
            }
          }
        }
        orientable = ok;
      }
    }

    const faceCount: number = pieceTriCount[p]!;
    const euler: number = vertCount - pieceEdgeCount + faceCount;
    const summary: IAutoMovieMeshPiece = {
      firstTriangle: pieceFirstTri[p]!,
      vertices: vertCount,
      edges: pieceEdgeCount,
      faces: faceCount,
      boundaryLoops,
      euler,
      manifold,
      orientable,
      consistentlyWound,
      genus: orientable === true ? (2 - euler - boundaryLoops) / 2 : null,
    };

    if (includeBoundaryCycles !== true) {
      result[p] = summary;
    } else if (manifold && consistentlyWound) {
      const oe: Int32Array = outEdge!;
      const rimStarts: number[] = [];
      for (
        let e: number = pieceEdgeHead[p]!;
        e !== -1;
        e = nextPieceEdge[e]!
      ) {
        if (edgeUseCount[e] !== 1) continue;
        const from: number =
          edgeForwardCount[e] === 1 ? edgeLow[e]! : edgeHigh[e]!;
        oe[from] = e;
        rimStarts.push(from);
      }
      const cycles: number[][] = [];
      for (let i: number = 0; i < rimStarts.length; ++i) {
        const start: number = rimStarts[i]!;
        if (oe[start] === -1) continue;
        const cycle: number[] = [];
        let vertex: number = start;
        do {
          const e: number = oe[vertex]!;
          oe[vertex] = -1;
          const forward: boolean = edgeForwardCount[e] === 1;
          cycle.push(indices[forward ? edgeSlotLow0[e]! : edgeSlotHigh0[e]!]!);
          vertex = forward ? edgeHigh[e]! : edgeLow[e]!;
        } while (vertex !== start);
        cycles.push(cycle);
      }
      result[p] = { ...summary, boundaryCycles: cycles };
    } else {
      result[p] = { ...summary, boundaryCycles: null };
    }
  }
  return result;
}

function findRoot(parent: Int32Array, index: number): number {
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

function joinRoots(parent: Int32Array, a: number, b: number): void {
  const ra: number = findRoot(parent, a);
  const rb: number = findRoot(parent, b);
  if (ra !== rb) parent[rb] = ra;
}
