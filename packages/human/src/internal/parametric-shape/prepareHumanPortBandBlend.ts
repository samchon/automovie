import { smoothstep5 } from "../skin-rig/smoothstep5";
import type { IHumanPortBandBlend } from "./IHumanPortBandBlend";
import type { IHumanPortBandDiagnostics } from "./IHumanPortBandDiagnostics";

/**
 * Prepare a fixed-topology quintic Hermite (`smoothstep5`) displacement
 * blender for uncovered vertices (port bands, root joins, relief-window
 * interiors) from the bordering covered Mode-A wall vertices (#5154).
 *
 * Precomputation (once per master topology):
 * - Builds undirected 1-ring edge adjacency over `indices`.
 * - Runs a multi-source BFS seeded from every covered vertex, propagating
 *   each seed's owner index and Euclidean edge-graph distance across uncovered
 *   vertices.
 * - For each uncovered vertex `v` reached by two distinct covered owner
 *   families (a port band bridging e.g. `trunk` and `arm`/`leg`), records the
 *   nearest boundary anchor in each family `(a, b)` and precomputes the
 *   C2-smooth quintic Hermite weight `w = smoothstep5(d_a / (d_a + d_b))` so
 *   `dp(v) = (1 - w) dp(a) + w dp(b)`.
 * - For each uncovered vertex reached by one covered owner family (e.g. inside
 *   a relief window or cap), records its nearest covered boundary anchor `a`
 *   with weight 1 (`dp(v) = dp(a)`).
 *
 * Per-frame evaluation runs in O(|bridged|) with zero allocations and keeps
 * seams between served walls and port bands watertight during interactive
 * slider drags.
 */
export function prepareHumanPortBandBlend(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  coordinates: ArrayLike<number>,
  coveredVertices: Uint32Array,
): IHumanPortBandBlend {
  const vertexCount: number = positions.length / 3;
  const covered: Uint8Array = new Uint8Array(vertexCount);
  for (let i: number = 0; i < coveredVertices.length; ++i)
    covered[coveredVertices[i]!] = 1;

  // Build CSR 1-ring undirected adjacency.
  const degree: Uint32Array = new Uint32Array(vertexCount);
  const triLen: number = indices.length;
  for (let i: number = 0; i < triLen; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    degree[a] = degree[a]! + 2;
    degree[b] = degree[b]! + 2;
    degree[c] = degree[c]! + 2;
  }
  const adjStarts: Uint32Array = new Uint32Array(vertexCount + 1);
  for (let v: number = 0; v < vertexCount; ++v)
    adjStarts[v + 1] = adjStarts[v]! + degree[v]!;
  const adjNeighbors: Uint32Array = new Uint32Array(adjStarts[vertexCount]!);
  const adjCursor: Uint32Array = new Uint32Array(
    adjStarts.subarray(0, vertexCount),
  );
  for (let i: number = 0; i < triLen; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    adjNeighbors[adjCursor[a]!] = b;
    adjCursor[a] = adjCursor[a]! + 1;
    adjNeighbors[adjCursor[a]!] = c;
    adjCursor[a] = adjCursor[a]! + 1;
    adjNeighbors[adjCursor[b]!] = a;
    adjCursor[b] = adjCursor[b]! + 1;
    adjNeighbors[adjCursor[b]!] = c;
    adjCursor[b] = adjCursor[b]! + 1;
    adjNeighbors[adjCursor[c]!] = a;
    adjCursor[c] = adjCursor[c]! + 1;
    adjNeighbors[adjCursor[c]!] = b;
    adjCursor[c] = adjCursor[c]! + 1;
  }

  // Two-anchor label propagation (primary owner anchor + distinct secondary owner anchor)
  // via boundary-only seeding and binary min-heap Dijkstra over uncovered vertices.
  const anchorA: Int32Array = new Int32Array(vertexCount).fill(-1);
  const ownerA: Int32Array = new Int32Array(vertexCount).fill(-1);
  const distA: Float64Array = new Float64Array(vertexCount).fill(Infinity);
  const anchorB: Int32Array = new Int32Array(vertexCount).fill(-1);
  const ownerB: Int32Array = new Int32Array(vertexCount).fill(-1);
  const distB: Float64Array = new Float64Array(vertexCount).fill(Infinity);

  // Flat binary min-heap keyed by Euclidean graph distance over uncovered states.
  const heapDist: number[] = [];
  const heapVertex: number[] = [];
  const heapSlot: number[] = [];

  function heapPush(dist: number, vertex: number, slot: number): void {
    let idx: number = heapDist.length;
    heapDist.push(dist);
    heapVertex.push(vertex);
    heapSlot.push(slot);
    while (idx > 0) {
      const parent: number = (idx - 1) >> 1;
      if (heapDist[parent]! <= dist) break;
      heapDist[idx] = heapDist[parent]!;
      heapVertex[idx] = heapVertex[parent]!;
      heapSlot[idx] = heapSlot[parent]!;
      idx = parent;
    }
    heapDist[idx] = dist;
    heapVertex[idx] = vertex;
    heapSlot[idx] = slot;
  }

  function relaxNeighbor(
    v: number,
    srcAnchor: number,
    srcOwner: number,
    nextDist: number,
  ): void {
    if (ownerA[v] === -1 || ownerA[v] === srcOwner) {
      if (nextDist + 1e-12 < distA[v]!) {
        anchorA[v] = srcAnchor;
        ownerA[v] = srcOwner;
        distA[v] = nextDist;
        heapPush(nextDist, v, 0);
      }
    } else if (nextDist + 1e-12 < distA[v]!) {
      // Demote current primary into secondary, install closer primary.
      anchorB[v] = anchorA[v]!;
      ownerB[v] = ownerA[v]!;
      distB[v] = distA[v]!;
      anchorA[v] = srcAnchor;
      ownerA[v] = srcOwner;
      distA[v] = nextDist;
      heapPush(nextDist, v, 0);
      heapPush(distB[v]!, v, 1);
    } else if (ownerB[v] === -1 || ownerB[v] === srcOwner) {
      if (nextDist + 1e-12 < distB[v]!) {
        anchorB[v] = srcAnchor;
        ownerB[v] = srcOwner;
        distB[v] = nextDist;
        heapPush(nextDist, v, 1);
      }
    } else if (nextDist + 1e-12 < distB[v]!) {
      anchorB[v] = srcAnchor;
      ownerB[v] = srcOwner;
      distB[v] = nextDist;
      heapPush(nextDist, v, 1);
    }
  }

  // Seed only uncovered vertices directly adjacent to covered boundary anchors,
  // skipping all interior covered vertices completely.
  for (let v: number = 0; v < vertexCount; ++v) {
    if (covered[v] !== 0) continue;
    const vx: number = positions[3 * v]!;
    const vy: number = positions[3 * v + 1]!;
    const vz: number = positions[3 * v + 2]!;
    const start: number = adjStarts[v]!;
    const end: number = adjStarts[v + 1]!;
    for (let e: number = start; e < end; ++e) {
      const u: number = adjNeighbors[e]!;
      if (covered[u] === 0) continue;
      const edgeLen: number = Math.hypot(
        positions[3 * u]! - vx,
        positions[3 * u + 1]! - vy,
        positions[3 * u + 2]! - vz,
      );
      const nextDist: number = edgeLen > 1e-12 ? edgeLen : 1e-6;
      relaxNeighbor(v, u, coordinates[3 * u]!, nextDist);
    }
  }

  while (heapDist.length > 0) {
    const poppedDist: number = heapDist[0]!;
    const u: number = heapVertex[0]!;
    const slot: number = heapSlot[0]!;
    const lastIdx: number = heapDist.length - 1;
    const lastDist: number = heapDist.pop()!;
    const lastVertex: number = heapVertex.pop()!;
    const lastSlot: number = heapSlot.pop()!;
    if (lastIdx > 0) {
      let idx: number = 0;
      const half: number = lastIdx >> 1;
      while (idx < half) {
        let child: number = (idx << 1) + 1;
        const right: number = child + 1;
        if (right < lastIdx && heapDist[right]! < heapDist[child]!)
          child = right;
        if (lastDist <= heapDist[child]!) break;
        heapDist[idx] = heapDist[child]!;
        heapVertex[idx] = heapVertex[child]!;
        heapSlot[idx] = heapSlot[child]!;
        idx = child;
      }
      heapDist[idx] = lastDist;
      heapVertex[idx] = lastVertex;
      heapSlot[idx] = lastSlot;
    }

    const currentDist: number = slot === 0 ? distA[u]! : distB[u]!;
    if (poppedDist > currentDist + 1e-12) continue;

    const srcAnchor: number = slot === 0 ? anchorA[u]! : anchorB[u]!;
    const srcOwner: number = slot === 0 ? ownerA[u]! : ownerB[u]!;
    const ux: number = positions[3 * u]!;
    const uy: number = positions[3 * u + 1]!;
    const uz: number = positions[3 * u + 2]!;
    const start: number = adjStarts[u]!;
    const end: number = adjStarts[u + 1]!;
    for (let e: number = start; e < end; ++e) {
      const v: number = adjNeighbors[e]!;
      if (covered[v] !== 0) continue;
      const edgeLen: number = Math.hypot(
        positions[3 * v]! - ux,
        positions[3 * v + 1]! - uy,
        positions[3 * v + 2]! - uz,
      );
      const nextDist: number = currentDist + (edgeLen > 1e-12 ? edgeLen : 1e-6);
      relaxNeighbor(v, srcAnchor, srcOwner, nextDist);
    }
  }

  let bridgedCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v)
    if (covered[v] === 0 && anchorA[v]! >= 0) bridgedCount += 1;

  const targetVertices: Uint32Array = new Uint32Array(bridgedCount);
  const firstAnchors: Uint32Array = new Uint32Array(bridgedCount);
  const secondAnchors: Int32Array = new Int32Array(bridgedCount);
  const secondWeights: Float64Array = new Float64Array(bridgedCount);

  // Group bridged vertices by (ownerA, ownerB) pair so partial Mode-A edits
  // iterate only port bands touching an active owner family.
  const pairIndexByKey: Map<string, number> = new Map();
  const pairOwnerAList: number[] = [];
  const pairOwnerBList: number[] = [];
  const pairCountsList: number[] = [];
  const vertexPair: Int32Array = new Int32Array(vertexCount).fill(-1);
  for (let v: number = 0; v < vertexCount; ++v) {
    if (covered[v] !== 0 || anchorA[v]! < 0) continue;
    const oa: number = ownerA[v]!;
    const ob: number = anchorB[v]! >= 0 ? ownerB[v]! : -1;
    const key: string = `${oa}:${ob}`;
    let pairIdx: number | undefined = pairIndexByKey.get(key);
    if (pairIdx === undefined) {
      pairIdx = pairOwnerAList.length;
      pairIndexByKey.set(key, pairIdx);
      pairOwnerAList.push(oa);
      pairOwnerBList.push(ob);
      pairCountsList.push(0);
    }
    pairCountsList[pairIdx] = pairCountsList[pairIdx]! + 1;
    vertexPair[v] = pairIdx;
  }

  const pairCount: number = pairOwnerAList.length;
  const pairOwnerA: Int32Array = Int32Array.from(pairOwnerAList);
  const pairOwnerB: Int32Array = Int32Array.from(pairOwnerBList);
  const pairStarts: Uint32Array = new Uint32Array(pairCount + 1);
  for (let p: number = 0; p < pairCount; ++p)
    pairStarts[p + 1] = pairStarts[p]! + pairCountsList[p]!;
  const pairCursor: Uint32Array = new Uint32Array(
    pairStarts.subarray(0, pairCount),
  );

  for (let v: number = 0; v < vertexCount; ++v) {
    const pairIdx: number = vertexPair[v]!;
    if (pairIdx < 0) continue;
    const out: number = pairCursor[pairIdx]!;
    pairCursor[pairIdx] = out + 1;
    targetVertices[out] = v;
    firstAnchors[out] = anchorA[v]!;
    const b: number = anchorB[v]!;
    if (b >= 0) {
      const da: number = distA[v]!;
      const db: number = distB[v]!;
      const total: number = da + db;
      const t: number = total > 0 ? da / total : 0;
      secondAnchors[out] = b;
      secondWeights[out] = smoothstep5(t);
    } else {
      secondAnchors[out] = -1;
      secondWeights[out] = 0;
    }
  }

  function blend(
    livePositions: Float64Array,
    masterPositions: ArrayLike<number>,
    diagnostics?: IHumanPortBandDiagnostics,
  ): void {
    let blended: number = 0;
    for (let i: number = 0; i < bridgedCount; ++i) {
      const v: number = targetVertices[i]!;
      const a: number = firstAnchors[i]!;
      const vo: number = 3 * v;
      const ao: number = 3 * a;
      const dax: number = livePositions[ao]! - masterPositions[ao]!;
      const day: number = livePositions[ao + 1]! - masterPositions[ao + 1]!;
      const daz: number = livePositions[ao + 2]! - masterPositions[ao + 2]!;
      const b: number = secondAnchors[i]!;
      if (b < 0) {
        if (dax === 0 && day === 0 && daz === 0) continue;
        livePositions[vo] = masterPositions[vo]! + dax;
        livePositions[vo + 1] = masterPositions[vo + 1]! + day;
        livePositions[vo + 2] = masterPositions[vo + 2]! + daz;
        blended += 1;
      } else {
        const bo: number = 3 * b;
        const dbx: number = livePositions[bo]! - masterPositions[bo]!;
        const dby: number = livePositions[bo + 1]! - masterPositions[bo + 1]!;
        const dbz: number = livePositions[bo + 2]! - masterPositions[bo + 2]!;
        if (
          dax === 0 &&
          day === 0 &&
          daz === 0 &&
          dbx === 0 &&
          dby === 0 &&
          dbz === 0
        )
          continue;
        const wb: number = secondWeights[i]!;
        const wa: number = 1 - wb;
        livePositions[vo] = masterPositions[vo]! + wa * dax + wb * dbx;
        livePositions[vo + 1] = masterPositions[vo + 1]! + wa * day + wb * dby;
        livePositions[vo + 2] = masterPositions[vo + 2]! + wa * daz + wb * dbz;
        blended += 1;
      }
    }
    if (diagnostics !== undefined) diagnostics.verticesBlended += blended;
  }

  function blendActive(
    livePositions: Float64Array,
    masterPositions: ArrayLike<number>,
    activeOwnerMask: Uint8Array,
    dirtyStamp: Uint32Array,
    stampValue: number,
    dirtyList: Uint32Array,
    dirtyCount: number,
    diagnostics?: IHumanPortBandDiagnostics,
  ): number {
    let nextDirtyCount: number = dirtyCount;
    let blended: number = 0;
    for (let p: number = 0; p < pairCount; ++p) {
      const oa: number = pairOwnerA[p]!;
      const ob: number = pairOwnerB[p]!;
      if (
        activeOwnerMask[oa] === 0 &&
        (ob < 0 || activeOwnerMask[ob] === 0)
      )
        continue;
      const start: number = pairStarts[p]!;
      const end: number = pairStarts[p + 1]!;
      for (let i: number = start; i < end; ++i) {
        const v: number = targetVertices[i]!;
        const a: number = firstAnchors[i]!;
        const vo: number = 3 * v;
        const ao: number = 3 * a;
        const dax: number = livePositions[ao]! - masterPositions[ao]!;
        const day: number = livePositions[ao + 1]! - masterPositions[ao + 1]!;
        const daz: number = livePositions[ao + 2]! - masterPositions[ao + 2]!;
        const b: number = secondAnchors[i]!;
        if (b < 0) {
          if (dax === 0 && day === 0 && daz === 0) continue;
          livePositions[vo] = masterPositions[vo]! + dax;
          livePositions[vo + 1] = masterPositions[vo + 1]! + day;
          livePositions[vo + 2] = masterPositions[vo + 2]! + daz;
        } else {
          const bo: number = 3 * b;
          const dbx: number = livePositions[bo]! - masterPositions[bo]!;
          const dby: number = livePositions[bo + 1]! - masterPositions[bo + 1]!;
          const dbz: number = livePositions[bo + 2]! - masterPositions[bo + 2]!;
          if (
            dax === 0 &&
            day === 0 &&
            daz === 0 &&
            dbx === 0 &&
            dby === 0 &&
            dbz === 0
          )
            continue;
          const wb: number = secondWeights[i]!;
          const wa: number = 1 - wb;
          livePositions[vo] = masterPositions[vo]! + wa * dax + wb * dbx;
          livePositions[vo + 1] =
            masterPositions[vo + 1]! + wa * day + wb * dby;
          livePositions[vo + 2] =
            masterPositions[vo + 2]! + wa * daz + wb * dbz;
        }
        blended += 1;
        if (dirtyStamp[v] !== stampValue) {
          dirtyStamp[v] = stampValue;
          dirtyList[nextDirtyCount] = v;
          nextDirtyCount += 1;
        }
      }
    }
    if (diagnostics !== undefined) diagnostics.verticesBlended += blended;
    return nextDirtyCount;
  }

  return { bridgedCount, blend, blendActive };
}
