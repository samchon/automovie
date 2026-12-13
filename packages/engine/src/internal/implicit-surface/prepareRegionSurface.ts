import type { IRegionSurfaceQuery } from "./IRegionSurfaceQuery";

/**
 * Prepare a fixed-topology BVH and welded pseudonormal topology for one
 * region's rest surface. Returns `null` when the region has no skin members.
 *
 * Derived from:
 * - Bærentzen & Aanæs (2005), "Signed Distance Computation Using the Angle
 *   Weighted Pseudonormal", IEEE TVCG 11(3):243-253; libigl
 *   `signed_distance.cpp` / `pseudonormal_test.cpp` (MPL 2.0).
 * - Bullet GImpact `btGImpactBvh.cpp` (zlib) / FCL `BVH_model-inl.h`
 *   (BSD 3-Clause) bottom-up refitted static AABB hierarchy.
 */
export function prepareRegionSurface(
  restPositions: ArrayLike<number>,
  members: Int32Array,
  vertexRegions: ArrayLike<number>,
  region: number,
  restFieldGrad: (x: number, y: number, z: number, out: Float64Array) => number,
  indices?: ArrayLike<number> | null,
  restNormals?: ArrayLike<number> | null,
): (() => IRegionSurfaceQuery) | null {
  if (members.length === 0) return null;

  // Build triangle topology when mesh indices are available and this region
  // owns at least one triangle.
  if (indices !== undefined && indices !== null && indices.length >= 3) {
    const triA: number[] = [];
    const triB: number[] = [];
    const triC: number[] = [];
    for (let t: number = 0; t < indices.length; t += 3) {
      const a: number = indices[t]!;
      const b: number = indices[t + 1]!;
      const c: number = indices[t + 2]!;
      if (
        vertexRegions[a] === region &&
        vertexRegions[b] === region &&
        vertexRegions[c] === region
      ) {
        triA.push(a);
        triB.push(b);
        triC.push(c);
      }
    }
    if (triA.length > 0) {
      return prepareTriangleSurface(
        restPositions,
        triA,
        triB,
        triC,
        restFieldGrad,
        restNormals,
      );
    }
  }

  return preparePointSurface(restPositions, members);
}

interface IBvhNode {
  left: number;
  right: number;
  start: number;
  count: number;
}

/** Build a median-split BVH in preorder so reverse linear index order is bottom-up. */
function buildStaticBvh(
  primCount: number,
  primBounds: Float64Array,
): {
  order: Int32Array;
  left: Int32Array;
  right: Int32Array;
  start: Int32Array;
  count: Int32Array;
  nodeCount: number;
} {
  const LEAF_LIMIT: number = 4;
  const order: Int32Array = new Int32Array(primCount);
  for (let i: number = 0; i < primCount; ++i) order[i] = i;
  const nodes: IBvhNode[] = [];
  const centroids: Float64Array = new Float64Array(3 * primCount);
  for (let i: number = 0; i < primCount; ++i) {
    centroids[3 * i] = 0.5 * (primBounds[6 * i]! + primBounds[6 * i + 3]!);
    centroids[3 * i + 1] =
      0.5 * (primBounds[6 * i + 1]! + primBounds[6 * i + 4]!);
    centroids[3 * i + 2] =
      0.5 * (primBounds[6 * i + 2]! + primBounds[6 * i + 5]!);
  }

  function build(s: number, c: number): number {
    const id: number = nodes.length;
    nodes.push({ left: -1, right: -1, start: s, count: c });
    if (c <= LEAF_LIMIT) return id;
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let i: number = s; i < s + c; ++i) {
      const p: number = order[i]!;
      const cx: number = centroids[3 * p]!;
      const cy: number = centroids[3 * p + 1]!;
      const cz: number = centroids[3 * p + 2]!;
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;
      if (cz < minZ) minZ = cz;
      if (cz > maxZ) maxZ = cz;
    }
    const dx: number = maxX - minX;
    const dy: number = maxY - minY;
    const dz: number = maxZ - minZ;
    const axis: number = dx >= dy && dx >= dz ? 0 : dy >= dz ? 1 : 2;
    const mid: number =
      axis === 0
        ? 0.5 * (minX + maxX)
        : axis === 1
          ? 0.5 * (minY + maxY)
          : 0.5 * (minZ + maxZ);
    let i: number = s;
    let j: number = s + c - 1;
    while (i <= j) {
      if (centroids[3 * order[i]! + axis]! < mid) {
        ++i;
      } else {
        const tmp: number = order[i]!;
        order[i] = order[j]!;
        order[j] = tmp;
        --j;
      }
    }
    let leftCount: number = i - s;
    if (leftCount === 0 || leftCount === c) leftCount = c >> 1;
    const leftId: number = build(s, leftCount);
    const rightId: number = build(s + leftCount, c - leftCount);
    nodes[id]!.left = leftId;
    nodes[id]!.right = rightId;
    nodes[id]!.count = 0;
    return id;
  }

  build(0, primCount);
  const nodeCount: number = nodes.length;
  const left: Int32Array = new Int32Array(nodeCount);
  const right: Int32Array = new Int32Array(nodeCount);
  const start: Int32Array = new Int32Array(nodeCount);
  const count: Int32Array = new Int32Array(nodeCount);
  for (let i: number = 0; i < nodeCount; ++i) {
    left[i] = nodes[i]!.left;
    right[i] = nodes[i]!.right;
    start[i] = nodes[i]!.start;
    count[i] = nodes[i]!.count;
  }
  return { order, left, right, start, count, nodeCount };
}

function pointBoxDist2(
  bounds: Float64Array,
  node: number,
  x: number,
  y: number,
  z: number,
): number {
  const o: number = 6 * node;
  let d2: number = 0;
  if (x < bounds[o]!) {
    const t: number = bounds[o]! - x;
    d2 += t * t;
  } else if (x > bounds[o + 3]!) {
    const t: number = x - bounds[o + 3]!;
    d2 += t * t;
  }
  if (y < bounds[o + 1]!) {
    const t: number = bounds[o + 1]! - y;
    d2 += t * t;
  } else if (y > bounds[o + 4]!) {
    const t: number = y - bounds[o + 4]!;
    d2 += t * t;
  }
  if (z < bounds[o + 2]!) {
    const t: number = bounds[o + 2]! - z;
    d2 += t * t;
  } else if (z > bounds[o + 5]!) {
    const t: number = z - bounds[o + 5]!;
    d2 += t * t;
  }
  return d2;
}

function prepareTriangleSurface(
  restPositions: ArrayLike<number>,
  rawA: readonly number[],
  rawB: readonly number[],
  rawC: readonly number[],
  restFieldGrad: (x: number, y: number, z: number, out: Float64Array) => number,
  restNormals?: ArrayLike<number> | null,
): () => IRegionSurfaceQuery {
  const origTriCount: number = rawA.length;
  // Orient triangle normals consistently outward against rest vertex normals
  // when available (falling back to -grad f of the rest field) so CW and CCW
  // meshes agree.
  const restGrad: Float64Array = new Float64Array(3);
  let outwardVote: number = 0;
  const hasNormals: boolean =
    restNormals !== undefined &&
    restNormals !== null &&
    restNormals.length >= restPositions.length;
  for (let t: number = 0; t < origTriCount; ++t) {
    const a: number = rawA[t]!;
    const b: number = rawB[t]!;
    const c: number = rawC[t]!;
    const ax: number = restPositions[3 * a]!;
    const ay: number = restPositions[3 * a + 1]!;
    const az: number = restPositions[3 * a + 2]!;
    const bx: number = restPositions[3 * b]!;
    const by: number = restPositions[3 * b + 1]!;
    const bz: number = restPositions[3 * b + 2]!;
    const cx: number = restPositions[3 * c]!;
    const cy: number = restPositions[3 * c + 1]!;
    const cz: number = restPositions[3 * c + 2]!;
    const nx: number = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const ny: number = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const nz: number = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (hasNormals) {
      outwardVote +=
        nx * (restNormals![3 * a]! + restNormals![3 * b]! + restNormals![3 * c]!) +
        ny *
          (restNormals![3 * a + 1]! +
            restNormals![3 * b + 1]! +
            restNormals![3 * c + 1]!) +
        nz *
          (restNormals![3 * a + 2]! +
            restNormals![3 * b + 2]! +
            restNormals![3 * c + 2]!);
    } else {
      restFieldGrad(
        (ax + bx + cx) / 3,
        (ay + by + cy) / 3,
        (az + bz + cz) / 3,
        restGrad,
      );
      outwardVote += -(
        nx * restGrad[0]! +
        ny * restGrad[1]! +
        nz * restGrad[2]!
      );
    }
  }
  const orient: number = outwardVote < 0 ? -1 : 1;
  // Weld coincident rest seam vertices (1 micrometre tolerance) using an
  // open-addressed integer hash table (zero string allocations) so edge and
  // corner-angle vertex pseudonormals stay continuous across UV/patch seams.
  const estVerts: number = Math.max(8, origTriCount);
  let pCap: number = 16;
  while (pCap < estVerts * 2) pCap <<= 1;
  let pMask: number = pCap - 1;
  let pSlots: Int32Array = new Int32Array(pCap).fill(-1);
  let pCapArr: number = Math.max(16, origTriCount);
  let physQX: Int32Array = new Int32Array(pCapArr);
  let physQY: Int32Array = new Int32Array(pCapArr);
  let physQZ: Int32Array = new Int32Array(pCapArr);
  let physRepArr: Int32Array = new Int32Array(pCapArr);
  let physCount: number = 0;

  function hash3(x: number, y: number, z: number): number {
    return (
      Math.imul(x, 73856093) ^
      Math.imul(y, 19349663) ^
      Math.imul(z, 83492791)
    );
  }

  function growPhysArrays(need: number): void {
    const next: number = Math.max(need, pCapArr * 2);
    const nqx: Int32Array = new Int32Array(next);
    const nqy: Int32Array = new Int32Array(next);
    const nqz: Int32Array = new Int32Array(next);
    const nrep: Int32Array = new Int32Array(next);
    nqx.set(physQX);
    nqy.set(physQY);
    nqz.set(physQZ);
    nrep.set(physRepArr);
    physQX = nqx;
    physQY = nqy;
    physQZ = nqz;
    physRepArr = nrep;
    pCapArr = next;
  }

  function rehashPhys(): void {
    pCap <<= 1;
    pMask = pCap - 1;
    pSlots = new Int32Array(pCap).fill(-1);
    for (let id: number = 0; id < physCount; ++id) {
      let slot: number =
        hash3(physQX[id]!, physQY[id]!, physQZ[id]!) & pMask;
      while (pSlots[slot] !== -1) slot = (slot + 1) & pMask;
      pSlots[slot] = id;
    }
  }

  function physOf(v: number): number {
    const qx: number = Math.round(restPositions[3 * v]! * 1e6);
    const qy: number = Math.round(restPositions[3 * v + 1]! * 1e6);
    const qz: number = Math.round(restPositions[3 * v + 2]! * 1e6);
    if (physCount * 2 >= pCap) rehashPhys();
    let slot: number = hash3(qx, qy, qz) & pMask;
    for (;;) {
      const id: number = pSlots[slot]!;
      if (id === -1) {
        const nid: number = physCount++;
        if (nid >= pCapArr) growPhysArrays(nid + 1);
        physQX[nid] = qx;
        physQY[nid] = qy;
        physQZ[nid] = qz;
        physRepArr[nid] = v;
        pSlots[slot] = nid;
        return nid;
      }
      if (physQX[id] === qx && physQY[id] === qy && physQZ[id] === qz)
        return id;
      slot = (slot + 1) & pMask;
    }
  }

  // Open-addressed integer edge table keyed by undirected physical pair
  // (min(u, v), max(u, v)). Tracks net half-edge balance (+1 for u < v,
  // -1 for u > v) so open cut-rim boundary half-edges are extracted in O(T)
  // with zero string allocations, and the same table assigns undirected edge
  // IDs for Bærentzen & Aanæs edge pseudonormals.
  let eCap: number = 16;
  while (eCap < origTriCount * 4) eCap <<= 1;
  let eMask: number = eCap - 1;
  let eSlots: Int32Array = new Int32Array(eCap).fill(-1);
  let eCapArr: number = Math.max(16, origTriCount * 2);
  let edgeU: Int32Array = new Int32Array(eCapArr);
  let edgeV: Int32Array = new Int32Array(eCapArr);
  let edgeBalance: Int32Array = new Int32Array(eCapArr);
  let edgeCount: number = 0;

  function hash2(u: number, v: number): number {
    return Math.imul(u, 0x9e3779b1) ^ Math.imul(v, 0x85ebca6b);
  }

  function growEdgeArrays(need: number): void {
    const next: number = Math.max(need, eCapArr * 2);
    const nu: Int32Array = new Int32Array(next);
    const nv: Int32Array = new Int32Array(next);
    const nb: Int32Array = new Int32Array(next);
    nu.set(edgeU);
    nv.set(edgeV);
    nb.set(edgeBalance);
    edgeU = nu;
    edgeV = nv;
    edgeBalance = nb;
    eCapArr = next;
  }

  function rehashEdges(): void {
    eCap <<= 1;
    eMask = eCap - 1;
    eSlots = new Int32Array(eCap).fill(-1);
    for (let id: number = 0; id < edgeCount; ++id) {
      let slot: number = hash2(edgeU[id]!, edgeV[id]!) & eMask;
      while (eSlots[slot] !== -1) slot = (slot + 1) & eMask;
      eSlots[slot] = id;
    }
  }

  function recordHalfEdge(u: number, v: number, delta: number): number {
    const lo: number = u < v ? u : v;
    const hi: number = u < v ? v : u;
    const sign: number = u < v ? delta : -delta;
    if (edgeCount * 2 >= eCap) rehashEdges();
    let slot: number = hash2(lo, hi) & eMask;
    for (;;) {
      const id: number = eSlots[slot]!;
      if (id === -1) {
        const nid: number = edgeCount++;
        if (nid >= eCapArr) growEdgeArrays(nid + 1);
        edgeU[nid] = lo;
        edgeV[nid] = hi;
        edgeBalance[nid] = sign;
        eSlots[slot] = nid;
        return nid;
      }
      if (edgeU[id] === lo && edgeV[id] === hi) {
        edgeBalance[id] = edgeBalance[id]! + sign;
        return id;
      }
      slot = (slot + 1) & eMask;
    }
  }

  // Build consistently outward-CCW skin triangles and collect boundary half-edges.
  const triVertList: number[] = [];
  const triPhysList: number[] = [];
  const triEdgeList: number[] = [];
  for (let t: number = 0; t < origTriCount; ++t) {
    const a: number = rawA[t]!;
    const b: number = orient > 0 ? rawB[t]! : rawC[t]!;
    const c: number = orient > 0 ? rawC[t]! : rawB[t]!;
    const pa: number = physOf(a);
    const pb: number = physOf(b);
    const pc: number = physOf(c);
    triVertList.push(a, b, c);
    triPhysList.push(pa, pb, pc);
    triEdgeList.push(
      recordHalfEdge(pa, pb, 1),
      recordHalfEdge(pb, pc, 1),
      recordHalfEdge(pc, pa, 1),
    );
  }

  // Extract unmatched open cut-rim half-edges and close each boundary loop
  // (length >= 3) with a virtual centroid fan (-1 - loopId) updated on refit,
  // guaranteeing Bærentzen & Aanæs (2005) Theorem 1 with zero open-rim sign flips.
  const boundaryU: number[] = [];
  const boundaryV: number[] = [];
  const outNext: Map<number, number[]> = new Map();
  for (let id: number = 0; id < edgeCount; ++id) {
    const bal: number = edgeBalance[id]!;
    if (bal === 0) continue;
    const u: number = bal > 0 ? edgeU[id]! : edgeV[id]!;
    const v: number = bal > 0 ? edgeV[id]! : edgeU[id]!;
    const idxEdge: number = boundaryU.length;
    boundaryU.push(u);
    boundaryV.push(v);
    let arr: number[] | undefined = outNext.get(u);
    if (arr === undefined) {
      arr = [];
      outNext.set(u, arr);
    }
    arr.push(idxEdge);
  }
  const visitedEdge: Uint8Array = new Uint8Array(boundaryU.length);
  const capLoops: Int32Array[] = [];
  for (let e0: number = 0; e0 < boundaryU.length; ++e0) {
    if (visitedEdge[e0]) continue;
    const vset: Set<number> = new Set();
    const loopEdgeIds: number[] = [];
    const walk: number[] = [e0];
    visitedEdge[e0] = 1;
    while (walk.length > 0) {
      const ei: number = walk.pop()!;
      loopEdgeIds.push(ei);
      const u: number = boundaryU[ei]!;
      const v: number = boundaryV[ei]!;
      vset.add(u);
      vset.add(v);
      for (const nextEi of outNext.get(v) ?? []) {
        if (!visitedEdge[nextEi]) {
          visitedEdge[nextEi] = 1;
          walk.push(nextEi);
        }
      }
    }
    if (loopEdgeIds.length < 3) continue;
    const loopId: number = capLoops.length;
    const capPhys: number = physCount++;
    const capVert: number = -1 - loopId;
    capLoops.push(
      Int32Array.from(vset, (pid: number): number => physRepArr[pid]!),
    );
    for (const ei of loopEdgeIds) {
      const u: number = boundaryU[ei]!;
      const v: number = boundaryV[ei]!;
      // Skin half-edge is u -> v; cap triangle (v, u, cap) matches outward CCW.
      triVertList.push(physRepArr[v]!, physRepArr[u]!, capVert);
      triPhysList.push(v, u, capPhys);
      triEdgeList.push(
        recordHalfEdge(v, u, 0),
        recordHalfEdge(u, capPhys, 0),
        recordHalfEdge(capPhys, v, 0),
      );
    }
  }

  const triCount: number = triVertList.length / 3;
  const triVerts: Int32Array = Int32Array.from(triVertList);
  const triPhys: Int32Array = Int32Array.from(triPhysList);
  const triEdges: Int32Array = Int32Array.from(triEdgeList);

  const initCapCoords: Float64Array = new Float64Array(3 * capLoops.length);
  for (let l: number = 0; l < capLoops.length; ++l) {
    const verts: Int32Array = capLoops[l]!;
    let sx: number = 0;
    let sy: number = 0;
    let sz: number = 0;
    for (let i: number = 0; i < verts.length; ++i) {
      const v: number = verts[i]!;
      sx += restPositions[3 * v]!;
      sy += restPositions[3 * v + 1]!;
      sz += restPositions[3 * v + 2]!;
    }
    initCapCoords[3 * l] = sx / verts.length;
    initCapCoords[3 * l + 1] = sy / verts.length;
    initCapCoords[3 * l + 2] = sz / verts.length;
  }

  const restBounds: Float64Array = new Float64Array(6 * triCount);
  for (let t: number = 0; t < triCount; ++t) {
    const a: number = triVerts[3 * t]!;
    const b: number = triVerts[3 * t + 1]!;
    const c: number = triVerts[3 * t + 2]!;
    const o: number = 6 * t;
    for (let k: number = 0; k < 3; ++k) {
      const va: number =
        a >= 0 ? restPositions[3 * a + k]! : initCapCoords[3 * (-1 - a) + k]!;
      const vb: number =
        b >= 0 ? restPositions[3 * b + k]! : initCapCoords[3 * (-1 - b) + k]!;
      const vc: number =
        c >= 0 ? restPositions[3 * c + k]! : initCapCoords[3 * (-1 - c) + k]!;
      restBounds[o + k] = Math.min(va, vb, vc);
      restBounds[o + 3 + k] = Math.max(va, vb, vc);
    }
  }

  const bvh = buildStaticBvh(triCount, restBounds);

  return function instantiate(): IRegionSurfaceQuery {
    const nodeBounds: Float64Array = new Float64Array(6 * bvh.nodeCount);
    const capCoords: Float64Array = new Float64Array(3 * capLoops.length);
    const faceNormals: Float64Array = new Float64Array(3 * triCount);
    const edgeNormals: Float64Array = new Float64Array(3 * edgeCount);
    const vertNormals: Float64Array = new Float64Array(3 * physCount);
    const stack: Int32Array = new Int32Array(64);
    const closest: Float64Array = new Float64Array(4); // [qx, qy, qz, featureCode]
    const fallbackGrad: Float64Array = new Float64Array(3);

    function refit(positions: ArrayLike<number>): void {
      for (let l: number = 0; l < capLoops.length; ++l) {
        const verts: Int32Array = capLoops[l]!;
        let sx: number = 0;
        let sy: number = 0;
        let sz: number = 0;
        for (let i: number = 0; i < verts.length; ++i) {
          const v: number = verts[i]!;
          sx += positions[3 * v]!;
          sy += positions[3 * v + 1]!;
          sz += positions[3 * v + 2]!;
        }
        capCoords[3 * l] = sx / verts.length;
        capCoords[3 * l + 1] = sy / verts.length;
        capCoords[3 * l + 2] = sz / verts.length;
      }
      edgeNormals.fill(0);
      vertNormals.fill(0);
      for (let t: number = 0; t < triCount; ++t) {
        const a: number = triVerts[3 * t]!;
        const b: number = triVerts[3 * t + 1]!;
        const c: number = triVerts[3 * t + 2]!;
        const ax: number =
          a >= 0 ? positions[3 * a]! : capCoords[3 * (-1 - a)]!;
        const ay: number =
          a >= 0 ? positions[3 * a + 1]! : capCoords[3 * (-1 - a) + 1]!;
        const az: number =
          a >= 0 ? positions[3 * a + 2]! : capCoords[3 * (-1 - a) + 2]!;
        const bx: number =
          b >= 0 ? positions[3 * b]! : capCoords[3 * (-1 - b)]!;
        const by: number =
          b >= 0 ? positions[3 * b + 1]! : capCoords[3 * (-1 - b) + 1]!;
        const bz: number =
          b >= 0 ? positions[3 * b + 2]! : capCoords[3 * (-1 - b) + 2]!;
        const cx: number =
          c >= 0 ? positions[3 * c]! : capCoords[3 * (-1 - c)]!;
        const cy: number =
          c >= 0 ? positions[3 * c + 1]! : capCoords[3 * (-1 - c) + 1]!;
        const cz: number =
          c >= 0 ? positions[3 * c + 2]! : capCoords[3 * (-1 - c) + 2]!;

        const abx: number = bx - ax;
        const aby: number = by - ay;
        const abz: number = bz - az;
        const acx: number = cx - ax;
        const acy: number = cy - ay;
        const acz: number = cz - az;
        const bcx: number = cx - bx;
        const bcy: number = cy - by;
        const bcz: number = cz - bz;

        const nx: number = aby * acz - abz * acy;
        const ny: number = abz * acx - abx * acz;
        const nz: number = abx * acy - aby * acx;
        const nLen: number = Math.hypot(nx, ny, nz);
        if (nLen <= 1e-18) {
          faceNormals[3 * t] = 0;
          faceNormals[3 * t + 1] = 0;
          faceNormals[3 * t + 2] = 0;
          continue;
        }
        const invN: number = 1 / nLen;
        const ux: number = nx * invN;
        const uy: number = ny * invN;
        const uz: number = nz * invN;
        faceNormals[3 * t] = ux;
        faceNormals[3 * t + 1] = uy;
        faceNormals[3 * t + 2] = uz;

        // Uniform edge pseudonormals (libigl signed_distance.cpp:68-76).
        for (let e: number = 0; e < 3; ++e) {
          const eid: number = 3 * triEdges[3 * t + e]!;
          edgeNormals[eid] = edgeNormals[eid]! + ux;
          edgeNormals[eid + 1] = edgeNormals[eid + 1]! + uy;
          edgeNormals[eid + 2] = edgeNormals[eid + 2]! + uz;
        }

        // Corner-angle weighted vertex pseudonormals (Bærentzen & Aanæs 2005).
        const lAB: number = Math.hypot(abx, aby, abz);
        const lAC: number = Math.hypot(acx, acy, acz);
        const lBC: number = Math.hypot(bcx, bcy, bcz);
        const angA: number =
          lAB > 1e-15 && lAC > 1e-15
            ? Math.acos(
                Math.max(
                  -1,
                  Math.min(1, (abx * acx + aby * acy + abz * acz) / (lAB * lAC)),
                ),
              )
            : 0;
        const angB: number =
          lAB > 1e-15 && lBC > 1e-15
            ? Math.acos(
                Math.max(
                  -1,
                  Math.min(
                    1,
                    (-abx * bcx - aby * bcy - abz * bcz) / (lAB * lBC),
                  ),
                ),
              )
            : 0;
        const angC: number = Math.max(0, Math.PI - angA - angB);

        const pa: number = 3 * triPhys[3 * t]!;
        const pb: number = 3 * triPhys[3 * t + 1]!;
        const pc: number = 3 * triPhys[3 * t + 2]!;
        vertNormals[pa] = vertNormals[pa]! + angA * ux;
        vertNormals[pa + 1] = vertNormals[pa + 1]! + angA * uy;
        vertNormals[pa + 2] = vertNormals[pa + 2]! + angA * uz;
        vertNormals[pb] = vertNormals[pb]! + angB * ux;
        vertNormals[pb + 1] = vertNormals[pb + 1]! + angB * uy;
        vertNormals[pb + 2] = vertNormals[pb + 2]! + angB * uz;
        vertNormals[pc] = vertNormals[pc]! + angC * ux;
        vertNormals[pc + 1] = vertNormals[pc + 1]! + angC * uy;
        vertNormals[pc + 2] = vertNormals[pc + 2]! + angC * uz;
      }

      // Bottom-up refit in reverse linear preorder (Bullet GImpact).
      for (let i: number = bvh.nodeCount - 1; i >= 0; --i) {
        const o: number = 6 * i;
        const c: number = bvh.count[i]!;
        if (c > 0) {
          let minX: number = Infinity;
          let minY: number = Infinity;
          let minZ: number = Infinity;
          let maxX: number = -Infinity;
          let maxY: number = -Infinity;
          let maxZ: number = -Infinity;
          const s: number = bvh.start[i]!;
          for (let k: number = s; k < s + c; ++k) {
            const t: number = bvh.order[k]!;
            for (let corner: number = 0; corner < 3; ++corner) {
              const v: number = triVerts[3 * t + corner]!;
              const vx: number =
                v >= 0 ? positions[3 * v]! : capCoords[3 * (-1 - v)]!;
              const vy: number =
                v >= 0 ? positions[3 * v + 1]! : capCoords[3 * (-1 - v) + 1]!;
              const vz: number =
                v >= 0 ? positions[3 * v + 2]! : capCoords[3 * (-1 - v) + 2]!;
              if (vx < minX) minX = vx;
              if (vx > maxX) maxX = vx;
              if (vy < minY) minY = vy;
              if (vy > maxY) maxY = vy;
              if (vz < minZ) minZ = vz;
              if (vz > maxZ) maxZ = vz;
            }
          }
          nodeBounds[o] = minX;
          nodeBounds[o + 1] = minY;
          nodeBounds[o + 2] = minZ;
          nodeBounds[o + 3] = maxX;
          nodeBounds[o + 4] = maxY;
          nodeBounds[o + 5] = maxZ;
        } else {
          const l: number = 6 * bvh.left[i]!;
          const r: number = 6 * bvh.right[i]!;
          nodeBounds[o] = Math.min(nodeBounds[l]!, nodeBounds[r]!);
          nodeBounds[o + 1] = Math.min(nodeBounds[l + 1]!, nodeBounds[r + 1]!);
          nodeBounds[o + 2] = Math.min(nodeBounds[l + 2]!, nodeBounds[r + 2]!);
          nodeBounds[o + 3] = Math.max(nodeBounds[l + 3]!, nodeBounds[r + 3]!);
          nodeBounds[o + 4] = Math.max(nodeBounds[l + 4]!, nodeBounds[r + 4]!);
          nodeBounds[o + 5] = Math.max(nodeBounds[l + 5]!, nodeBounds[r + 5]!);
        }
      }
    }

    function signedDistance(
      px: number,
      py: number,
      pz: number,
      positions: ArrayLike<number>,
      fieldGrad?: (
        x: number,
        y: number,
        z: number,
        out: Float64Array,
      ) => number,
      hit?: Float64Array,
    ): number {
      let bestDist2: number = Infinity;
      let bestTri: number = -1;
      let bestFeature: number = 0; // 0: face, 1: eAB, 2: eBC, 3: eCA, 4: vA, 5: vB, 6: vC
      let bestQx: number = 0;
      let bestQy: number = 0;
      let bestQz: number = 0;

      let sp: number = 0;
      stack[sp++] = 0;
      while (sp > 0) {
        const node: number = stack[--sp]!;
        if (pointBoxDist2(nodeBounds, node, px, py, pz) >= bestDist2) continue;
        const c: number = bvh.count[node]!;
        if (c > 0) {
          const s: number = bvh.start[node]!;
          for (let k: number = s; k < s + c; ++k) {
            const t: number = bvh.order[k]!;
            const a: number = triVerts[3 * t]!;
            const b: number = triVerts[3 * t + 1]!;
            const ci: number = triVerts[3 * t + 2]!;
            const d2: number = closestPointOnTriangle(
              px,
              py,
              pz,
              a >= 0 ? positions[3 * a]! : capCoords[3 * (-1 - a)]!,
              a >= 0 ? positions[3 * a + 1]! : capCoords[3 * (-1 - a) + 1]!,
              a >= 0 ? positions[3 * a + 2]! : capCoords[3 * (-1 - a) + 2]!,
              b >= 0 ? positions[3 * b]! : capCoords[3 * (-1 - b)]!,
              b >= 0 ? positions[3 * b + 1]! : capCoords[3 * (-1 - b) + 1]!,
              b >= 0 ? positions[3 * b + 2]! : capCoords[3 * (-1 - b) + 2]!,
              ci >= 0 ? positions[3 * ci]! : capCoords[3 * (-1 - ci)]!,
              ci >= 0 ? positions[3 * ci + 1]! : capCoords[3 * (-1 - ci) + 1]!,
              ci >= 0 ? positions[3 * ci + 2]! : capCoords[3 * (-1 - ci) + 2]!,
              closest,
            );
            if (d2 < bestDist2) {
              bestDist2 = d2;
              bestTri = t;
              bestQx = closest[0]!;
              bestQy = closest[1]!;
              bestQz = closest[2]!;
              bestFeature = closest[3]!;
            }
          }
        } else {
          const l: number = bvh.left[node]!;
          const r: number = bvh.right[node]!;
          const dl: number = pointBoxDist2(nodeBounds, l, px, py, pz);
          const dr: number = pointBoxDist2(nodeBounds, r, px, py, pz);
          if (dl < dr) {
            if (dr < bestDist2) stack[sp++] = r;
            if (dl < bestDist2) stack[sp++] = l;
          } else {
            if (dl < bestDist2) stack[sp++] = l;
            if (dr < bestDist2) stack[sp++] = r;
          }
        }
      }

      if (bestTri < 0) {
        if (hit !== undefined) {
          hit[0] = 0;
          hit[1] = 0;
          hit[2] = 0;
          hit[3] = 0;
        }
        return Infinity;
      }
      let nx: number;
      let ny: number;
      let nz: number;
      if (bestFeature === 0) {
        nx = faceNormals[3 * bestTri]!;
        ny = faceNormals[3 * bestTri + 1]!;
        nz = faceNormals[3 * bestTri + 2]!;
      } else if (bestFeature <= 3) {
        const eid: number = 3 * triEdges[3 * bestTri + (bestFeature - 1)]!;
        nx = edgeNormals[eid]!;
        ny = edgeNormals[eid + 1]!;
        nz = edgeNormals[eid + 2]!;
      } else {
        const pid: number = 3 * triPhys[3 * bestTri + (bestFeature - 4)]!;
        nx = vertNormals[pid]!;
        ny = vertNormals[pid + 1]!;
        nz = vertNormals[pid + 2]!;
      }
      if (nx === 0 && ny === 0 && nz === 0 && fieldGrad !== undefined) {
        fieldGrad(bestQx, bestQy, bestQz, fallbackGrad);
        nx = -fallbackGrad[0]!;
        ny = -fallbackGrad[1]!;
        nz = -fallbackGrad[2]!;
      }
      if (hit !== undefined) {
        const nLen: number = Math.hypot(nx, ny, nz);
        if (nLen > 1e-12) {
          hit[0] = nx / nLen;
          hit[1] = ny / nLen;
          hit[2] = nz / nLen;
        } else {
          hit[0] = 0;
          hit[1] = 0;
          hit[2] = 0;
        }
        hit[3] = bestTri >= origTriCount ? 1 : 0;
      }
      const dx: number = px - bestQx;
      const dy: number = py - bestQy;
      const dz: number = pz - bestQz;
      const dot: number = dx * nx + dy * ny + dz * nz;
      const dist: number = Math.sqrt(bestDist2);
      return dot < 0 ? -dist : dist;
    }

    return { refit, signedDistance };
  };
}

/**
 * Closest point on triangle ABC to P (Ericson, Real-Time Collision Detection,
 * section 5.1.5). Writes `[qx, qy, qz, feature]` into `out` and returns
 * squared distance `|P - Q|^2`.
 * Feature codes: 0=face, 1=edge AB, 2=edge BC, 3=edge CA, 4=A, 5=B, 6=C.
 */
function closestPointOnTriangle(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  out: Float64Array,
): number {
  const abx: number = bx - ax;
  const aby: number = by - ay;
  const abz: number = bz - az;
  const acx: number = cx - ax;
  const acy: number = cy - ay;
  const acz: number = cz - az;
  const apx: number = px - ax;
  const apy: number = py - ay;
  const apz: number = pz - az;

  const d1: number = abx * apx + aby * apy + abz * apz;
  const d2: number = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) {
    out[0] = ax;
    out[1] = ay;
    out[2] = az;
    out[3] = 4;
    return apx * apx + apy * apy + apz * apz;
  }

  const bpx: number = px - bx;
  const bpy: number = py - by;
  const bpz: number = pz - bz;
  const d3: number = abx * bpx + aby * bpy + abz * bpz;
  const d4: number = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) {
    out[0] = bx;
    out[1] = by;
    out[2] = bz;
    out[3] = 5;
    return bpx * bpx + bpy * bpy + bpz * bpz;
  }

  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v: number = d1 / (d1 - d3);
    const qx: number = ax + v * abx;
    const qy: number = ay + v * aby;
    const qz: number = az + v * abz;
    out[0] = qx;
    out[1] = qy;
    out[2] = qz;
    out[3] = 1;
    return (px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2;
  }

  const cpx: number = px - cx;
  const cpy: number = py - cy;
  const cpz: number = pz - cz;
  const d5: number = abx * cpx + aby * cpy + abz * cpz;
  const d6: number = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) {
    out[0] = cx;
    out[1] = cy;
    out[2] = cz;
    out[3] = 6;
    return cpx * cpx + cpy * cpy + cpz * cpz;
  }

  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w: number = d2 / (d2 - d6);
    const qx: number = ax + w * acx;
    const qy: number = ay + w * acy;
    const qz: number = az + w * acz;
    out[0] = qx;
    out[1] = qy;
    out[2] = qz;
    out[3] = 3;
    return (px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2;
  }

  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w: number = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const qx: number = bx + w * (cx - bx);
    const qy: number = by + w * (cy - by);
    const qz: number = bz + w * (cz - bz);
    out[0] = qx;
    out[1] = qy;
    out[2] = qz;
    out[3] = 2;
    return (px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2;
  }

  const denom: number = 1 / (va + vb + vc);
  const v: number = vb * denom;
  const w: number = vc * denom;
  const qx: number = ax + abx * v + acx * w;
  const qy: number = ay + aby * v + acy * w;
  const qz: number = az + abz * v + acz * w;
  out[0] = qx;
  out[1] = qy;
  out[2] = qz;
  out[3] = 0;
  return (px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2;
}

/** Point-cloud fallback when triangle indices are not supplied. */
function preparePointSurface(
  restPositions: ArrayLike<number>,
  members: Int32Array,
): () => IRegionSurfaceQuery {
  const n: number = members.length;
  const restBounds: Float64Array = new Float64Array(6 * n);
  for (let i: number = 0; i < n; ++i) {
    const v: number = members[i]!;
    const x: number = restPositions[3 * v]!;
    const y: number = restPositions[3 * v + 1]!;
    const z: number = restPositions[3 * v + 2]!;
    restBounds[6 * i] = x;
    restBounds[6 * i + 1] = y;
    restBounds[6 * i + 2] = z;
    restBounds[6 * i + 3] = x;
    restBounds[6 * i + 4] = y;
    restBounds[6 * i + 5] = z;
  }
  const bvh = buildStaticBvh(n, restBounds);

  return function instantiate(): IRegionSurfaceQuery {
    const nodeBounds: Float64Array = new Float64Array(6 * bvh.nodeCount);
    const stack: Int32Array = new Int32Array(64);
    const grad: Float64Array = new Float64Array(3);

    function refit(positions: ArrayLike<number>): void {
      for (let i: number = bvh.nodeCount - 1; i >= 0; --i) {
        const o: number = 6 * i;
        const c: number = bvh.count[i]!;
        if (c > 0) {
          let minX: number = Infinity;
          let minY: number = Infinity;
          let minZ: number = Infinity;
          let maxX: number = -Infinity;
          let maxY: number = -Infinity;
          let maxZ: number = -Infinity;
          const s: number = bvh.start[i]!;
          for (let k: number = s; k < s + c; ++k) {
            const v: number = members[bvh.order[k]!]!;
            const vx: number = positions[3 * v]!;
            const vy: number = positions[3 * v + 1]!;
            const vz: number = positions[3 * v + 2]!;
            if (vx < minX) minX = vx;
            if (vx > maxX) maxX = vx;
            if (vy < minY) minY = vy;
            if (vy > maxY) maxY = vy;
            if (vz < minZ) minZ = vz;
            if (vz > maxZ) maxZ = vz;
          }
          nodeBounds[o] = minX;
          nodeBounds[o + 1] = minY;
          nodeBounds[o + 2] = minZ;
          nodeBounds[o + 3] = maxX;
          nodeBounds[o + 4] = maxY;
          nodeBounds[o + 5] = maxZ;
        } else {
          const l: number = 6 * bvh.left[i]!;
          const r: number = 6 * bvh.right[i]!;
          nodeBounds[o] = Math.min(nodeBounds[l]!, nodeBounds[r]!);
          nodeBounds[o + 1] = Math.min(nodeBounds[l + 1]!, nodeBounds[r + 1]!);
          nodeBounds[o + 2] = Math.min(nodeBounds[l + 2]!, nodeBounds[r + 2]!);
          nodeBounds[o + 3] = Math.max(nodeBounds[l + 3]!, nodeBounds[r + 3]!);
          nodeBounds[o + 4] = Math.max(nodeBounds[l + 4]!, nodeBounds[r + 4]!);
          nodeBounds[o + 5] = Math.max(nodeBounds[l + 5]!, nodeBounds[r + 5]!);
        }
      }
    }

    function signedDistance(
      px: number,
      py: number,
      pz: number,
      positions: ArrayLike<number>,
      fieldGrad?: (
        x: number,
        y: number,
        z: number,
        out: Float64Array,
      ) => number,
      hit?: Float64Array,
    ): number {
      let bestDist2: number = Infinity;
      let bestV: number = -1;
      let sp: number = 0;
      stack[sp++] = 0;
      while (sp > 0) {
        const node: number = stack[--sp]!;
        if (pointBoxDist2(nodeBounds, node, px, py, pz) >= bestDist2) continue;
        const c: number = bvh.count[node]!;
        if (c > 0) {
          const s: number = bvh.start[node]!;
          for (let k: number = s; k < s + c; ++k) {
            const v: number = members[bvh.order[k]!]!;
            const dx: number = px - positions[3 * v]!;
            const dy: number = py - positions[3 * v + 1]!;
            const dz: number = pz - positions[3 * v + 2]!;
            const d2: number = dx * dx + dy * dy + dz * dz;
            if (d2 < bestDist2) {
              bestDist2 = d2;
              bestV = v;
            }
          }
        } else {
          const l: number = bvh.left[node]!;
          const r: number = bvh.right[node]!;
          const dl: number = pointBoxDist2(nodeBounds, l, px, py, pz);
          const dr: number = pointBoxDist2(nodeBounds, r, px, py, pz);
          if (dl < dr) {
            if (dr < bestDist2) stack[sp++] = r;
            if (dl < bestDist2) stack[sp++] = l;
          } else {
            if (dl < bestDist2) stack[sp++] = l;
            if (dr < bestDist2) stack[sp++] = r;
          }
        }
      }
      if (bestV < 0 || fieldGrad === undefined) {
        if (hit !== undefined) {
          hit[0] = 0;
          hit[1] = 0;
          hit[2] = 0;
          hit[3] = 0;
        }
        return Math.sqrt(bestDist2);
      }
      const ux: number = positions[3 * bestV]!;
      const uy: number = positions[3 * bestV + 1]!;
      const uz: number = positions[3 * bestV + 2]!;
      fieldGrad(ux, uy, uz, grad);
      const gLen: number = Math.hypot(grad[0]!, grad[1]!, grad[2]!);
      if (!(gLen > 1e-12)) {
        if (hit !== undefined) {
          hit[0] = 0;
          hit[1] = 0;
          hit[2] = 0;
          hit[3] = 0;
        }
        return Math.sqrt(bestDist2);
      }
      // Field increases inward, so `-grad / |grad|` is the outward normal.
      // Return signed height along the outward normal so points over the
      // interior of a coarse face are not falsely rejected by tangential offset.
      const nx: number = -grad[0]! / gLen;
      const ny: number = -grad[1]! / gLen;
      const nz: number = -grad[2]! / gLen;
      if (hit !== undefined) {
        hit[0] = nx;
        hit[1] = ny;
        hit[2] = nz;
        hit[3] = 0;
      }
      return (px - ux) * nx + (py - uy) * ny + (pz - uz) * nz;
    }

    return { refit, signedDistance };
  };
}
