import { segmentShare } from "../segment-geometry/segmentShare";
import type { IRegionSurfaceQuery } from "./IRegionSurfaceQuery";

/**
 * Prepare a fixed-topology BVH and order-2 Fast Winding Number surface query
 * for one region's rest surface. Returns `null` when the region has no skin
 * members.
 *
 * Derived from:
 * - Barill, Dickson, Schmidt, Levin & Jacobson (SIGGRAPH 2018), "Fast Winding
 *   Numbers for Soups and Clouds", ACM TOG 37(4); SideFX `UT_SolidAngle`
 *   (MIT License, `libigl/include/igl/FastWindingNumberForSoups.h` L6085-6119,
 *   L6487-7298), using Van Oosterom & Strackee (1983) exact leaf solid angles
 *   and order-2 dipole/quadrupole/octupole Taylor expansions (`beta = 2.5`).
 * - Jacobson, Kavan & Sorkine-Hornung (SIGGRAPH 2013), "Robust Inside-Outside
 *   Segmentation using Generalized Winding Numbers" (`w = 0.5` harmonic
 *   minimal-surface closure across open cut rims without synthetic cap faces).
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
  regionTris?: Int32Array,
): (() => IRegionSurfaceQuery) | null {
  if (members.length === 0) return null;

  if (indices !== undefined && indices !== null && indices.length >= 3) {
    let triA: ArrayLike<number>;
    let triB: ArrayLike<number>;
    let triC: ArrayLike<number>;
    if (regionTris !== undefined) {
      // The caller's fused scan already bucketed the region's triangles in
      // buffer order; de-interleaving repacks the identical sequence.
      const triCount: number = regionTris.length / 3;
      const a: Int32Array = new Int32Array(triCount);
      const b: Int32Array = new Int32Array(triCount);
      const c: Int32Array = new Int32Array(triCount);
      for (let t: number = 0; t < triCount; ++t) {
        a[t] = regionTris[3 * t]!;
        b[t] = regionTris[3 * t + 1]!;
        c[t] = regionTris[3 * t + 2]!;
      }
      triA = a;
      triB = b;
      triC = c;
    } else {
      const scanA: number[] = [];
      const scanB: number[] = [];
      const scanC: number[] = [];
      for (let t: number = 0; t < indices.length; t += 3) {
        const a: number = indices[t]!;
        const b: number = indices[t + 1]!;
        const c: number = indices[t + 2]!;
        if (
          vertexRegions[a] === region &&
          vertexRegions[b] === region &&
          vertexRegions[c] === region
        ) {
          scanA.push(a);
          scanB.push(b);
          scanC.push(c);
        }
      }
      triA = scanA;
      triB = scanB;
      triC = scanC;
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

/**
 * Signed solid angle of outward-CCW triangle `(a, b, c)` seen from `q`
 * (Van Oosterom & Strackee 1983; SideFX `UTsignedSolidAngleTri`, MIT).
 */
function signedSolidAngleTriangle(
  vectors: Float64Array,
  a: number,
  b: number,
  c: number,
): number {
  const qax: number = vectors[a]!;
  const qay: number = vectors[a + 1]!;
  const qaz: number = vectors[a + 2]!;
  const qbx: number = vectors[b]!;
  const qby: number = vectors[b + 1]!;
  const qbz: number = vectors[b + 2]!;
  const qcx: number = vectors[c]!;
  const qcy: number = vectors[c + 1]!;
  const qcz: number = vectors[c + 2]!;
  const bax: number = qbx - qax;
  const bay: number = qby - qay;
  const baz: number = qbz - qaz;
  const cax: number = qcx - qax;
  const cay: number = qcy - qay;
  const caz: number = qcz - qaz;
  const num: number =
    qax * (bay * caz - baz * cay) +
    qay * (baz * cax - bax * caz) +
    qaz * (bax * cay - bay * cax);
  if (num === 0) return 0;
  const den: number =
    1 +
    (qax * qbx + qay * qby + qaz * qbz) +
    (qax * qcx + qay * qcy + qaz * qcz) +
    (qbx * qcx + qby * qcy + qbz * qcz);
  return 2 * Math.atan2(num, den);
}

/**
 * Per-node order-2 `UT_SolidAngle` multipole layout (27 doubles):
 * `[0]` area, `[1..3]` avgP, `[4..6]` N, `[7..9]` Nii (Nxx, Nyy, Nzz),
 * `[10..15]` Nxy, Nyx, Nyz, Nzy, Nzx, Nxz,
 * `[16..18]` Niii (Nxxx, Nyyy, Nzzz), `[19]` 2*(Nxyz+Nyzx+Nzxy),
 * `[20..25]` 2Nxxy+Nyxx, 2Nxxz+Nzxx, 2Nyyz+Nzyy, 2Nyyx+Nxyy, 2Nzzx+Nxzz, 2Nzzy+Nyzz,
 * `[26]` maxPDist2.
 */
const FWN_STRIDE: number = 27;

/** Squared Barnes-Hut opening ratio `beta^2` (`beta = 2.5` -> `maxErr < 1.3e-3` at order 2). */
const FWN_BETA2: number = 6.25;

/** Largest error of a winding number at that ratio. */
const WINDING_ERROR: number = 1.3e-3;

/** Exact inverse 4*pi factor converting solid angle (steradians) to winding number. */
const INV_FOUR_PI: number = 1 / (4 * Math.PI);

/** Exact second central moment factor of a triangle: `int_T (x-P)_i(x-P)_j dA / A`. */
const TRI_MOMENT_SCALE: number = 1 / 12;

function prepareTriangleSurface(
  restPositions: ArrayLike<number>,
  rawA: ArrayLike<number>,
  rawB: ArrayLike<number>,
  rawC: ArrayLike<number>,
  restFieldGrad: (x: number, y: number, z: number, out: Float64Array) => number,
  restNormals?: ArrayLike<number> | null,
): () => IRegionSurfaceQuery {
  const triCount: number = rawA.length;
  // Orient triangle normals consistently outward against rest vertex normals
  // when available (falling back to -grad f of the rest field) so CW and CCW
  // meshes agree.
  const restGrad: Float64Array = new Float64Array(3);
  let outwardVote: number = 0;
  const hasNormals: boolean =
    restNormals !== undefined &&
    restNormals !== null &&
    restNormals.length >= restPositions.length;
  for (let t: number = 0; t < triCount; ++t) {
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
        nx *
          (restNormals![3 * a]! +
            restNormals![3 * b]! +
            restNormals![3 * c]!) +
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

  // Detect whether this welded region submesh has any open cut-rim boundary
  // half-edges using zero-string open-addressed integer hashing (1 um weld).
  let pCap: number = 16;
  while (pCap < Math.max(8, triCount) * 2) pCap <<= 1;
  let pMask: number = pCap - 1;
  let pSlots: Int32Array = new Int32Array(pCap).fill(-1);
  let pCapArr: number = Math.max(16, triCount);
  let physQX: Int32Array = new Int32Array(pCapArr);
  let physQY: Int32Array = new Int32Array(pCapArr);
  let physQZ: Int32Array = new Int32Array(pCapArr);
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
    nqx.set(physQX);
    nqy.set(physQY);
    nqz.set(physQZ);
    physQX = nqx;
    physQY = nqy;
    physQZ = nqz;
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
        pSlots[slot] = nid;
        return nid;
      }
      if (physQX[id] === qx && physQY[id] === qy && physQZ[id] === qz)
        return id;
      slot = (slot + 1) & pMask;
    }
  }

  let eCap: number = 16;
  while (eCap < triCount * 4) eCap <<= 1;
  let eMask: number = eCap - 1;
  let eSlots: Int32Array = new Int32Array(eCap).fill(-1);
  let eCapArr: number = Math.max(16, triCount * 2);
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

  function recordHalfEdge(u: number, v: number): void {
    const lo: number = u < v ? u : v;
    const hi: number = u < v ? v : u;
    const sign: number = u < v ? 1 : -1;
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
        return;
      }
      if (edgeU[id] === lo && edgeV[id] === hi) {
        edgeBalance[id] = edgeBalance[id]! + sign;
        return;
      }
      slot = (slot + 1) & eMask;
    }
  }

  const triVerts: Int32Array = new Int32Array(3 * triCount);
  const restBounds: Float64Array = new Float64Array(6 * triCount);
  for (let t: number = 0; t < triCount; ++t) {
    const a: number = rawA[t]!;
    const b: number = orient > 0 ? rawB[t]! : rawC[t]!;
    const c: number = orient > 0 ? rawC[t]! : rawB[t]!;
    triVerts[3 * t] = a;
    triVerts[3 * t + 1] = b;
    triVerts[3 * t + 2] = c;
    const pa: number = physOf(a);
    const pb: number = physOf(b);
    const pc: number = physOf(c);
    recordHalfEdge(pa, pb);
    recordHalfEdge(pb, pc);
    recordHalfEdge(pc, pa);
    const o: number = 6 * t;
    for (let k: number = 0; k < 3; ++k) {
      const va: number = restPositions[3 * a + k]!;
      const vb: number = restPositions[3 * b + k]!;
      const vc: number = restPositions[3 * c + k]!;
      restBounds[o + k] = Math.min(va, vb, vc);
      restBounds[o + 3 + k] = Math.max(va, vb, vc);
    }
  }

  let open: boolean = false;
  for (let id: number = 0; id < edgeCount; ++id) {
    if (edgeBalance[id] !== 0) {
      open = true;
      break;
    }
  }

  // Directions depend on the query and the posed vertex. Attribute copies
  // welded for edge counting may move apart, so index the original ids.
  const localSlots: Int32Array = new Int32Array(triVerts.length);
  const slotOf: Map<number, number> = new Map();
  for (let i: number = 0; i < triVerts.length; ++i) {
    const v: number = triVerts[i]!;
    let slot: number | undefined = slotOf.get(v);
    if (slot === undefined) {
      slot = slotOf.size;
      slotOf.set(v, slot);
    }
    localSlots[i] = slot;
  }
  const localCount: number = slotOf.size;
  const source: Int32Array = Int32Array.from(slotOf.keys());
  const bvh = buildStaticBvh(triCount, restBounds);

  return function instantiate(): IRegionSurfaceQuery {
    const nodeBounds: Float64Array = new Float64Array(6 * bvh.nodeCount);
    const fwn: Float64Array = new Float64Array(FWN_STRIDE * bvh.nodeCount);
    const stack: Int32Array = new Int32Array(64);
    const distStack: Float64Array = new Float64Array(64);
    // Reusable leaf scratch (`LEAF_LIMIT = 4`, 12 doubles per triangle:
    // px, py, pz, nx, ny, nz, ixx, iyy, izz, ixy, iyz, izx).
    const leafTri: Float64Array = new Float64Array(4 * 12);

    const positions: Float64Array = new Float64Array(3 * localCount);
    const moved: Uint8Array = new Uint8Array(localCount);
    const dirty: Uint8Array = new Uint8Array(bvh.nodeCount);
    let initialized: boolean = false;

    function refit(input: ArrayLike<number>): void {
      // Partial refit as in Bullet btOptimizedBvh::refitPartial (d3afe76132).
      // Here we know the exact moved vertices, even if their bounds did not
      // change. A leaf's winding moments depend on each of its corners.
      let changes: number = 0;
      for (let slot: number = 0; slot < localCount; ++slot) {
        const offset: number = 3 * source[slot]!;
        const x: number = input[offset]!;
        const y: number = input[offset + 1]!;
        const z: number = input[offset + 2]!;
        const at: number = 3 * slot;
        if (initialized && Object.is(positions[at], x) &&
            Object.is(positions[at + 1], y) && Object.is(positions[at + 2], z)) {
          moved[slot] = 0;
          continue;
        }
        positions[at] = x;
        positions[at + 1] = y;
        positions[at + 2] = z;
        moved[slot] = 1;
        ++changes;
      }
      if (changes === 0) return;
      initialized = true;
      const partial: boolean = changes < localCount;

      // Bottom-up refit in reverse linear preorder (Bullet GImpact) building
      // AABB bounds and order-2 UT_SolidAngle multipole moments in one pass.
      for (let i: number = bvh.nodeCount - 1; i >= 0; --i) {
        const bo: number = 6 * i;
        const fo: number = FWN_STRIDE * i;
        const c: number = bvh.count[i]!;
        if (partial) {
          let changed: number = 0;
          if (c > 0) {
            const first: number = bvh.start[i]!;
            for (let k: number = first; k < first + c; ++k) {
              const corner: number = 3 * bvh.order[k]!;
              changed = moved[localSlots[corner]!]! |
                moved[localSlots[corner +
                  1]!]! | moved[localSlots[corner +
                  2]!]!;
              if (changed !== 0) break;
            }
          } else changed = dirty[bvh.left[i]!]! | dirty[bvh.right[i]!]!;
          dirty[i] = changed;
          if (changed === 0) continue;
        }
        if (c > 0) {
          let minX: number = Infinity;
          let minY: number = Infinity;
          let minZ: number = Infinity;
          let maxX: number = -Infinity;
          let maxY: number = -Infinity;
          let maxZ: number = -Infinity;
          let areaSum: number = 0;
          let apx: number = 0;
          let apy: number = 0;
          let apz: number = 0;
          let nxSum: number = 0;
          let nySum: number = 0;
          let nzSum: number = 0;
          const s: number = bvh.start[i]!;
          let lOff: number = 0;
          for (let k: number = s; k < s + c; ++k) {
            const t: number = bvh.order[k]!;
            const a: number = localSlots[3 * t]!;
            const b: number = localSlots[3 * t + 1]!;
            const ci: number = localSlots[3 * t + 2]!;
            const ax: number = positions[3 * a]!;
            const ay: number = positions[3 * a + 1]!;
            const az: number = positions[3 * a + 2]!;
            const bx: number = positions[3 * b]!;
            const by: number = positions[3 * b + 1]!;
            const bz: number = positions[3 * b + 2]!;
            const cx: number = positions[3 * ci]!;
            const cy: number = positions[3 * ci + 1]!;
            const cz: number = positions[3 * ci + 2]!;
            if (ax < minX) minX = ax;
            if (ax > maxX) maxX = ax;
            if (bx < minX) minX = bx;
            if (bx > maxX) maxX = bx;
            if (cx < minX) minX = cx;
            if (cx > maxX) maxX = cx;
            if (ay < minY) minY = ay;
            if (ay > maxY) maxY = ay;
            if (by < minY) minY = by;
            if (by > maxY) maxY = by;
            if (cy < minY) minY = cy;
            if (cy > maxY) maxY = cy;
            if (az < minZ) minZ = az;
            if (az > maxZ) maxZ = az;
            if (bz < minZ) minZ = bz;
            if (bz > maxZ) maxZ = bz;
            if (cz < minZ) minZ = cz;
            if (cz > maxZ) maxZ = cz;
            const nx: number =
              0.5 * ((by - ay) * (cz - az) - (bz - az) * (cy - ay));
            const ny: number =
              0.5 * ((bz - az) * (cx - ax) - (bx - ax) * (cz - az));
            const nz: number =
              0.5 * ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
            const n2: number = nx * nx + ny * ny + nz * nz;
            const area: number =
              n2 > 1e-200 && n2 < 1e200
                ? Math.sqrt(n2)
                : Math.hypot(nx, ny, nz);
            const px: number = (ax + bx + cx) / 3;
            const py: number = (ay + by + cy) / 3;
            const pz: number = (az + bz + cz) / 3;
            areaSum += area;
            apx += area * px;
            apy += area * py;
            apz += area * pz;
            nxSum += nx;
            nySum += ny;
            nzSum += nz;
            const dax: number = ax - px;
            const day: number = ay - py;
            const daz: number = az - pz;
            const dbx: number = bx - px;
            const dby: number = by - py;
            const dbz: number = bz - pz;
            const dcx: number = cx - px;
            const dcy: number = cy - py;
            const dcz: number = cz - pz;
            leafTri[lOff] = px;
            leafTri[lOff + 1] = py;
            leafTri[lOff + 2] = pz;
            leafTri[lOff + 3] = nx;
            leafTri[lOff + 4] = ny;
            leafTri[lOff + 5] = nz;
            leafTri[lOff + 6] =
              TRI_MOMENT_SCALE * (dax * dax + dbx * dbx + dcx * dcx);
            leafTri[lOff + 7] =
              TRI_MOMENT_SCALE * (day * day + dby * dby + dcy * dcy);
            leafTri[lOff + 8] =
              TRI_MOMENT_SCALE * (daz * daz + dbz * dbz + dcz * dcz);
            leafTri[lOff + 9] =
              TRI_MOMENT_SCALE * (dax * day + dbx * dby + dcx * dcy);
            leafTri[lOff + 10] =
              TRI_MOMENT_SCALE * (day * daz + dby * dbz + dcy * dcz);
            leafTri[lOff + 11] =
              TRI_MOMENT_SCALE * (daz * dax + dbz * dbx + dcz * dcx);
            lOff += 12;
          }
          nodeBounds[bo] = minX;
          nodeBounds[bo + 1] = minY;
          nodeBounds[bo + 2] = minZ;
          nodeBounds[bo + 3] = maxX;
          nodeBounds[bo + 4] = maxY;
          nodeBounds[bo + 5] = maxZ;
          const avgPx: number = areaSum > 0
            ? apx / areaSum
            : 0.5 * (minX + maxX);
          const avgPy: number = areaSum > 0
            ? apy / areaSum
            : 0.5 * (minY + maxY);
          const avgPz: number = areaSum > 0
            ? apz / areaSum
            : 0.5 * (minZ + maxZ);
          let nxx: number = 0;
          let nyy: number = 0;
          let nzz: number = 0;
          let nxy: number = 0;
          let nyx: number = 0;
          let nyz: number = 0;
          let nzy: number = 0;
          let nzx: number = 0;
          let nxz: number = 0;
          let nxxx: number = 0;
          let nyyy: number = 0;
          let nzzz: number = 0;
          let sumP: number = 0;
          let m2xxy: number = 0;
          let m2xxz: number = 0;
          let m2yyz: number = 0;
          let m2yyx: number = 0;
          let m2zzx: number = 0;
          let m2zzy: number = 0;
          for (let off: number = 0; off < lOff; off += 12) {
            const dx: number = leafTri[off]! - avgPx;
            const dy: number = leafTri[off + 1]! - avgPy;
            const dz: number = leafTri[off + 2]! - avgPz;
            const nx: number = leafTri[off + 3]!;
            const ny: number = leafTri[off + 4]!;
            const nz: number = leafTri[off + 5]!;
            nxx += nx * dx;
            nyy += ny * dy;
            nzz += nz * dz;
            nxy += nx * dy;
            nyx += ny * dx;
            nyz += ny * dz;
            nzy += nz * dy;
            nzx += nz * dx;
            nxz += nx * dz;
            const sxx: number = leafTri[off + 6]! + dx * dx;
            const syy: number = leafTri[off + 7]! + dy * dy;
            const szz: number = leafTri[off + 8]! + dz * dz;
            const sxy: number = leafTri[off + 9]! + dx * dy;
            const syz: number = leafTri[off + 10]! + dy * dz;
            const szx: number = leafTri[off + 11]! + dz * dx;
            nxxx += nx * sxx;
            nyyy += ny * syy;
            nzzz += nz * szz;
            sumP += 2 * (nx * syz + ny * szx + nz * sxy);
            m2xxy += 2 * nx * sxy + ny * sxx;
            m2xxz += 2 * nx * szx + nz * sxx;
            m2yyz += 2 * ny * syz + nz * syy;
            m2yyx += 2 * ny * sxy + nx * syy;
            m2zzx += 2 * nz * szx + nx * szz;
            m2zzy += 2 * nz * syz + ny * szz;
          }
          const mdx: number = Math.max(avgPx - minX, maxX - avgPx);
          const mdy: number = Math.max(avgPy - minY, maxY - avgPy);
          const mdz: number = Math.max(avgPz - minZ, maxZ - avgPz);
          fwn[fo] = areaSum;
          fwn[fo + 1] = avgPx;
          fwn[fo + 2] = avgPy;
          fwn[fo + 3] = avgPz;
          fwn[fo + 4] = nxSum;
          fwn[fo + 5] = nySum;
          fwn[fo + 6] = nzSum;
          fwn[fo + 7] = nxx;
          fwn[fo + 8] = nyy;
          fwn[fo + 9] = nzz;
          fwn[fo + 10] = nxy;
          fwn[fo + 11] = nyx;
          fwn[fo + 12] = nyz;
          fwn[fo + 13] = nzy;
          fwn[fo + 14] = nzx;
          fwn[fo + 15] = nxz;
          fwn[fo + 16] = nxxx;
          fwn[fo + 17] = nyyy;
          fwn[fo + 18] = nzzz;
          fwn[fo + 19] = sumP;
          fwn[fo + 20] = m2xxy;
          fwn[fo + 21] = m2xxz;
          fwn[fo + 22] = m2yyz;
          fwn[fo + 23] = m2yyx;
          fwn[fo + 24] = m2zzx;
          fwn[fo + 25] = m2zzy;
          fwn[fo + 26] = mdx * mdx + mdy * mdy + mdz * mdz;
        } else {
          const li: number = bvh.left[i]!;
          const ri: number = bvh.right[i]!;
          const lb: number = 6 * li;
          const rb: number = 6 * ri;
          const minX: number = Math.min(nodeBounds[lb]!, nodeBounds[rb]!);
          const minY: number = Math.min(
            nodeBounds[lb + 1]!,
            nodeBounds[rb + 1]!,
          );
          const minZ: number = Math.min(
            nodeBounds[lb + 2]!,
            nodeBounds[rb + 2]!,
          );
          const maxX: number = Math.max(
            nodeBounds[lb + 3]!,
            nodeBounds[rb + 3]!,
          );
          const maxY: number = Math.max(
            nodeBounds[lb + 4]!,
            nodeBounds[rb + 4]!,
          );
          const maxZ: number = Math.max(
            nodeBounds[lb + 5]!,
            nodeBounds[rb + 5]!,
          );
          nodeBounds[bo] = minX;
          nodeBounds[bo + 1] = minY;
          nodeBounds[bo + 2] = minZ;
          nodeBounds[bo + 3] = maxX;
          nodeBounds[bo + 4] = maxY;
          nodeBounds[bo + 5] = maxZ;
          const lf: number = FWN_STRIDE * li;
          const rf: number = FWN_STRIDE * ri;
          const lA: number = fwn[lf]!;
          const rA: number = fwn[rf]!;
          const areaSum: number = lA + rA;
          const avgPx: number =
            areaSum > 0
              ? (lA * fwn[lf + 1]! + rA * fwn[rf + 1]!) / areaSum
              : 0.5 * (minX + maxX);
          const avgPy: number =
            areaSum > 0
              ? (lA * fwn[lf + 2]! + rA * fwn[rf + 2]!) / areaSum
              : 0.5 * (minY + maxY);
          const avgPz: number =
            areaSum > 0
              ? (lA * fwn[lf + 3]! + rA * fwn[rf + 3]!) / areaSum
              : 0.5 * (minZ + maxZ);
          let nxx: number = fwn[lf + 7]! + fwn[rf + 7]!;
          let nyy: number = fwn[lf + 8]! + fwn[rf + 8]!;
          let nzz: number = fwn[lf + 9]! + fwn[rf + 9]!;
          let nxy: number = 0;
          let nyx: number = 0;
          let nyz: number = 0;
          let nzy: number = 0;
          let nzx: number = 0;
          let nxz: number = 0;
          let nxxx: number = fwn[lf + 16]! + fwn[rf + 16]!;
          let nyyy: number = fwn[lf + 17]! + fwn[rf + 17]!;
          let nzzz: number = fwn[lf + 18]! + fwn[rf + 18]!;
          let sumP: number = fwn[lf + 19]! + fwn[rf + 19]!;
          let m2xxy: number = fwn[lf + 20]! + fwn[rf + 20]!;
          let m2xxz: number = fwn[lf + 21]! + fwn[rf + 21]!;
          let m2yyz: number = fwn[lf + 22]! + fwn[rf + 22]!;
          let m2yyx: number = fwn[lf + 23]! + fwn[rf + 23]!;
          let m2zzx: number = fwn[lf + 24]! + fwn[rf + 24]!;
          let m2zzy: number = fwn[lf + 25]! + fwn[rf + 25]!;
          // Parallel-axis shift of child multipole moments to parent avgP
          // (SideFX UT_SolidAngle L7061-7114).
          for (let ci: number = 0; ci < 2; ++ci) {
            const cf: number = ci === 0 ? lf : rf;
            const dx: number = fwn[cf + 1]! - avgPx;
            const dy: number = fwn[cf + 2]! - avgPy;
            const dz: number = fwn[cf + 3]! - avgPz;
            const nx: number = fwn[cf + 4]!;
            const ny: number = fwn[cf + 5]!;
            const nz: number = fwn[cf + 6]!;
            const cxx: number = fwn[cf + 7]!;
            const cyy: number = fwn[cf + 8]!;
            const czz: number = fwn[cf + 9]!;
            const cxy: number = fwn[cf + 10]!;
            const cyx: number = fwn[cf + 11]!;
            const cyz: number = fwn[cf + 12]!;
            const czy: number = fwn[cf + 13]!;
            const czx: number = fwn[cf + 14]!;
            const cxz: number = fwn[cf + 15]!;
            nxx += nx * dx;
            nyy += ny * dy;
            nzz += nz * dz;
            const txy: number = cxy + nx * dy;
            const tyx: number = cyx + ny * dx;
            const tyz: number = cyz + ny * dz;
            const tzy: number = czy + nz * dy;
            const tzx: number = czx + nz * dx;
            const txz: number = cxz + nx * dz;
            nxy += txy;
            nyx += tyx;
            nyz += tyz;
            nzy += tzy;
            nzx += tzx;
            nxz += txz;
            nxxx += 2 * dx * cxx + dx * dx * nx;
            nyyy += 2 * dy * cyy + dy * dy * ny;
            nzzz += 2 * dz * czz + dz * dz * nz;
            sumP +=
              dx * (cyz + czy + tyz + tzy) +
              dy * (czx + cxz + tzx + txz) +
              dz * (cxy + cyx + txy + tyx);
            m2xxy +=
              2 * (dy * cxx + dx * cxy + nx * dx * dy) +
              2 * cyx * dx +
              ny * dx * dx;
            m2xxz +=
              2 * (dz * cxx + dx * cxz + nx * dx * dz) +
              2 * czx * dx +
              nz * dx * dx;
            m2yyz +=
              2 * (dz * cyy + dy * cyz + ny * dy * dz) +
              2 * czy * dy +
              nz * dy * dy;
            m2yyx +=
              2 * (dx * cyy + dy * cyx + ny * dy * dx) +
              2 * cxy * dy +
              nx * dy * dy;
            m2zzx +=
              2 * (dx * czz + dz * czx + nz * dz * dx) +
              2 * cxz * dz +
              nx * dz * dz;
            m2zzy +=
              2 * (dy * czz + dz * czy + nz * dz * dy) +
              2 * cyz * dz +
              ny * dz * dz;
          }
          const mdx: number = Math.max(avgPx - minX, maxX - avgPx);
          const mdy: number = Math.max(avgPy - minY, maxY - avgPy);
          const mdz: number = Math.max(avgPz - minZ, maxZ - avgPz);
          fwn[fo] = areaSum;
          fwn[fo + 1] = avgPx;
          fwn[fo + 2] = avgPy;
          fwn[fo + 3] = avgPz;
          fwn[fo + 4] = fwn[lf + 4]! + fwn[rf + 4]!;
          fwn[fo + 5] = fwn[lf + 5]! + fwn[rf + 5]!;
          fwn[fo + 6] = fwn[lf + 6]! + fwn[rf + 6]!;
          fwn[fo + 7] = nxx;
          fwn[fo + 8] = nyy;
          fwn[fo + 9] = nzz;
          fwn[fo + 10] = nxy;
          fwn[fo + 11] = nyx;
          fwn[fo + 12] = nyz;
          fwn[fo + 13] = nzy;
          fwn[fo + 14] = nzx;
          fwn[fo + 15] = nxz;
          fwn[fo + 16] = nxxx;
          fwn[fo + 17] = nyyy;
          fwn[fo + 18] = nzzz;
          fwn[fo + 19] = sumP;
          fwn[fo + 20] = m2xxy;
          fwn[fo + 21] = m2xxz;
          fwn[fo + 22] = m2yyz;
          fwn[fo + 23] = m2yyx;
          fwn[fo + 24] = m2zzx;
          fwn[fo + 25] = m2zzy;
          fwn[fo + 26] = mdx * mdx + mdy * mdy + mdz * mdz;
        }
      }
    }

    const directions: Float64Array = new Float64Array(3 * localCount);
    const stamps: Uint32Array = new Uint32Array(localCount);
    let query: number = 0;
    function direction(
      corner: number,
      positions: ArrayLike<number>,
      px: number,
      py: number,
      pz: number,
    ): number {
      const slot: number = localSlots[corner]!;
      const offset: number = 3 * slot;
      if (stamps[slot] === query) return offset;
      const v: number = 3 * triVerts[corner]!;
      const x: number = positions[v]! - px;
      const y: number = positions[v + 1]! - py;
      const z: number = positions[v + 2]! - pz;
      const d2: number = x * x + y * y + z * z;
      const length: number =
        d2 > 1e-200 && d2 < 1e200 ? Math.sqrt(d2) : Math.hypot(x, y, z);
      if (length === 0) return -1;
      const inv: number = 1 / length;
      directions[offset] = x * inv;
      directions[offset + 1] = y * inv;
      directions[offset + 2] = z * inv;
      stamps[slot] = query;
      return offset;
    }

    function windingNumber(
      px: number,
      py: number,
      pz: number,
      positions: ArrayLike<number>,
    ): number {
      if (++query > 0xffffffff) {
        stamps.fill(0);
        query = 1;
      }
      let omega: number = 0;
      let sp: number = 0;
      stack[sp++] = 0;
      while (sp > 0) {
        const node: number = stack[--sp]!;
        const fo: number = FWN_STRIDE * node;
        const qx: number = px - fwn[fo + 1]!;
        const qy: number = py - fwn[fo + 2]!;
        const qz: number = pz - fwn[fo + 3]!;
        const q2: number = qx * qx + qy * qy + qz * qz;
        if (q2 > FWN_BETA2 * fwn[fo + 26]!) {
          const iq2: number = 1 / q2;
          const iq: number = Math.sqrt(iq2);
          const rx: number = qx * iq;
          const ry: number = qy * iq;
          const rz: number = qz * iq;
          const r2x: number = rx * rx;
          const r2y: number = ry * ry;
          const r2z: number = rz * rz;
          const w0: number =
            -iq2 *
            (rx * fwn[fo + 4]! + ry * fwn[fo + 5]! + rz * fwn[fo + 6]!);
          const nxx: number = fwn[fo + 7]!;
          const nyy: number = fwn[fo + 8]!;
          const nzz: number = fwn[fo + 9]!;
          const w1: number =
            iq2 *
            iq *
            (nxx +
              nyy +
              nzz -
              3 *
                (r2x * nxx +
                  r2y * nyy +
                  r2z * nzz +
                  rx * ry * (fwn[fo + 10]! + fwn[fo + 11]!) +
                  ry * rz * (fwn[fo + 12]! + fwn[fo + 13]!) +
                  rz * rx * (fwn[fo + 14]! + fwn[fo + 15]!)));
          const nxxx: number = fwn[fo + 16]!;
          const nyyy: number = fwn[fo + 17]!;
          const nzzz: number = fwn[fo + 18]!;
          const m2xxy: number = fwn[fo + 20]!;
          const m2xxz: number = fwn[fo + 21]!;
          const m2yyz: number = fwn[fo + 22]!;
          const m2yyx: number = fwn[fo + 23]!;
          const m2zzx: number = fwn[fo + 24]!;
          const m2zzy: number = fwn[fo + 25]!;
          const t0x: number = 3 * nxxx + m2yyx + m2zzx;
          const t0y: number = 3 * nyyy + m2zzy + m2xxy;
          const t0z: number = 3 * nzzz + m2xxz + m2yyz;
          const t1x: number = ry * m2xxy + rz * m2xxz;
          const t1y: number = rz * m2yyz + rx * m2yyx;
          const t1z: number = rx * m2zzx + ry * m2zzy;
          const w2: number =
            iq2 *
            iq2 *
            (1.5 * (rx * t0x + ry * t0y + rz * t0z) -
              7.5 *
                (r2x * rx * nxxx +
                  r2y * ry * nyyy +
                  r2z * rz * nzzz +
                  rx * ry * rz * fwn[fo + 19]! +
                  r2x * t1x +
                  r2y * t1y +
                  r2z * t1z));
          const contrib: number = w0 + w1 + w2;
          // Multipole `iq2 * iq2` can overflow binary64 near tight clusters.
          if (iq2 * iq2 !== Infinity && Math.abs(contrib) !== Infinity) {
            omega += contrib;
            continue;
          }
        }
        const c: number = bvh.count[node]!;
        if (c > 0) {
          const s: number = bvh.start[node]!;
          for (let k: number = s; k < s + c; ++k) {
            const t: number = bvh.order[k]!;
            const a: number = direction(3 * t, positions, px, py, pz);
            const b: number = direction(3 * t + 1, positions, px, py, pz);
            const ci: number = direction(3 * t + 2, positions, px, py, pz);
            if (a >= 0 && b >= 0 && ci >= 0)
              omega += signedSolidAngleTriangle(directions, a, b, ci);
          }
        } else {
          stack[sp++] = bvh.right[node]!;
          stack[sp++] = bvh.left[node]!;
        }
      }
      return omega * INV_FOUR_PI;
    }

    function signedDistance(
      px: number,
      py: number,
      pz: number,
      positions: ArrayLike<number>,
      _fieldGrad?: Parameters<IRegionSurfaceQuery["signedDistance"]>[4],
      limit: number = Infinity,
    ): number {
      // The winding number scales the distance, so it tells how far away a
      // triangle can still bring the result below the limit. The search then
      // starts from that radius and prunes every farther node.
      const w: number = windingNumber(px, py, pz, positions);
      const scale: number = Math.max(-1, Math.min(1, 1 - 2 * w));
      // The margin keeps a distance that rounds onto the limit in the search.
      const reach: number = scale > 0 ? limit / scale * (1 + 1e-12) : Infinity;
      const nearest: number = nearestDistance2(
        px,
        py,
        pz,
        positions,
        reach * reach,
      );
      if (nearest === reach * reach) return Infinity;
      const dist: number = Math.sqrt(nearest);
      return dist <= 1e-12 ? 0 : scale * dist;
    }

    function clears(
      px: number,
      py: number,
      pz: number,
      radius: number,
      positions: ArrayLike<number>,
      limit: number,
    ): boolean {
      // No point is farther than its distance, so a near triangle decides.
      if (touches(px, py, pz, positions, (radius + limit) * (1 + 1e-12)))
        return false;
      const most: number = windingNumber(px, py, pz, positions) +
        radius * windingSlope(px, py, pz, radius) + 2 * WINDING_ERROR;
      const scale: number = Math.min(1, 1 - 2 * most);
      if (!(scale > 0)) return false;
      return !touches(
        px,
        py,
        pz,
        positions,
        (radius + limit / scale) * (1 + 1e-12),
      );
    }

    /**
     * Bound how fast the winding number changes per metre anywhere in a ball.
     *
     * Derived: an oriented area `dA` seen from a distance `s` spans the solid angle
     * `n . q / s^3 dA`, whose gradient is `2 dA / s^3` at most. No area of a node is
     * closer to the ball than its box.
     */
    function windingSlope(
      px: number,
      py: number,
      pz: number,
      radius: number,
    ): number {
      let slope: number = 0;
      let sp: number = 0;
      stack[sp++] = 0;
      while (sp > 0) {
        const node: number = stack[--sp]!;
        const distance: number = Math.sqrt(pointBoxDist2(nodeBounds, node, px, py, pz)) -
          radius;
        const leaf: boolean = bvh.count[node]! > 0;
        // A node as wide as its distance gains little from being opened.
        if (
          distance > 0 &&
          (leaf ||
          fwn[FWN_STRIDE * node +
          26]! < distance * distance)
        )
          slope += fwn[FWN_STRIDE * node]! / (distance * distance * distance);
        else if (leaf) return Infinity;
        else {
          stack[sp++] = bvh.right[node]!;
          stack[sp++] = bvh.left[node]!;
        }
      }
      return slope / (2 * Math.PI);
    }

    /** Whether a triangle comes closer to a point than `reach`. */
    function touches(
      px: number,
      py: number,
      pz: number,
      positions: ArrayLike<number>,
      reach: number,
    ): boolean {
      const reach2: number = reach * reach;
      return nearestDistance2(px, py, pz, positions, reach2, reach2) < reach2;
    }

    /**
     * Squared distance to the closest triangle, or `reach2` when none is closer than
     * that. Any triangle closer than `enough2` ends the search with its own distance.
     */
    function nearestDistance2(
      px: number,
      py: number,
      pz: number,
      positions: ArrayLike<number>,
      reach2: number,
      enough2: number = 0,
    ): number {
      let bestDist2: number = reach2;
      let sp: number = 0;
      const rootD: number = pointBoxDist2(nodeBounds, 0, px, py, pz);
      if (rootD < bestDist2) {
        stack[0] = 0;
        distStack[0] = rootD;
        sp = 1;
      }
      while (sp > 0) {
        --sp;
        if (distStack[sp]! >= bestDist2) continue;
        const node: number = stack[sp]!;
        const c: number = bvh.count[node]!;
        if (c > 0) {
          const s: number = bvh.start[node]!;
          for (let k: number = s; k < s + c; ++k) {
            const t: number = bvh.order[k]!;
            const a: number = 3 * triVerts[3 * t]!;
            const b: number = 3 * triVerts[3 * t + 1]!;
            const ci: number = 3 * triVerts[3 * t + 2]!;
            const d2: number = pointTriangleDistance2(
              px,
              py,
              pz,
              positions[a]!,
              positions[a + 1]!,
              positions[a + 2]!,
              positions[b]!,
              positions[b + 1]!,
              positions[b + 2]!,
              positions[ci]!,
              positions[ci + 1]!,
              positions[ci + 2]!,
            );
            if (d2 < bestDist2) bestDist2 = d2;
          }
          if (bestDist2 < enough2) return bestDist2;
        } else {
          const l: number = bvh.left[node]!;
          const r: number = bvh.right[node]!;
          const dl: number = pointBoxDist2(nodeBounds, l, px, py, pz);
          const dr: number = pointBoxDist2(nodeBounds, r, px, py, pz);
          if (dl < dr) {
            if (dr < bestDist2) {
              stack[sp] = r;
              distStack[sp] = dr;
              ++sp;
            }
            if (dl < bestDist2) {
              stack[sp] = l;
              distStack[sp] = dl;
              ++sp;
            }
          } else {
            if (dl < bestDist2) {
              stack[sp] = l;
              distStack[sp] = dl;
              ++sp;
            }
            if (dr < bestDist2) {
              stack[sp] = r;
              distStack[sp] = dr;
              ++sp;
            }
          }
        }
      }

      return bestDist2;
    }

    return { open, refit, signedDistance, clears };
  };
}

/**
 * Squared distance from point `(px, py, pz)` to triangle ABC (Ericson 2005,
 * section 5.1.5, `ClosestPtPointTriangle`), omitting barycentric weight writes.
 */
function pointTriangleDistance2(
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
  if (d1 <= 0 && d2 <= 0) return apx * apx + apy * apy + apz * apz;
  const bpx: number = px - bx;
  const bpy: number = py - by;
  const bpz: number = pz - bz;
  const d3: number = abx * bpx + aby * bpy + abz * bpz;
  const d4: number = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return bpx * bpx + bpy * bpy + bpz * bpz;
  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const along: number = d1 / (d1 - d3);
    const dx: number = apx - along * abx;
    const dy: number = apy - along * aby;
    const dz: number = apz - along * abz;
    return dx * dx + dy * dy + dz * dz;
  }
  const cpx: number = px - cx;
  const cpy: number = py - cy;
  const cpz: number = pz - cz;
  const d5: number = abx * cpx + aby * cpy + abz * cpz;
  const d6: number = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return cpx * cpx + cpy * cpy + cpz * cpz;
  let v: number;
  let w: number;
  const vb: number = d5 * d2 - d1 * d6;
  const va: number = d3 * d6 - d5 * d4;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    v = 0;
    w = d2 / (d2 - d6);
  } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    v = 1 - w;
  } else {
    const total: number = va + vb + vc;
    if (total > 0) {
      v = vb / total;
      w = vc / total;
    } else {
      const bcx: number = cx - bx;
      const bcy: number = cy - by;
      const bcz: number = cz - bz;
      const ab: number = segmentShare(d1, abx * abx + aby * aby + abz * abz);
      const bc: number = segmentShare(
        bcx * bpx + bcy * bpy + bcz * bpz,
        bcx * bcx + bcy * bcy + bcz * bcz,
      );
      const ac: number = segmentShare(d2, acx * acx + acy * acy + acz * acz);
      const x1: number = apx - ab * abx;
      const y1: number = apy - ab * aby;
      const z1: number = apz - ab * abz;
      const onAb: number = x1 * x1 + y1 * y1 + z1 * z1;
      const x2: number = bpx - bc * bcx;
      const y2: number = bpy - bc * bcy;
      const z2: number = bpz - bc * bcz;
      const onBc: number = x2 * x2 + y2 * y2 + z2 * z2;
      const x3: number = apx - ac * acx;
      const y3: number = apy - ac * acy;
      const z3: number = apz - ac * acz;
      const onAc: number = x3 * x3 + y3 * y3 + z3 * z3;
      if (onAc < onAb && onAc < onBc) return onAc;
      return onBc < onAb ? onBc : onAb;
    }
  }
  const x: number = apx - v * abx - w * acx;
  const y: number = apy - v * aby - w * acy;
  const z: number = apz - v * abz - w * acz;
  return x * x + y * y + z * z;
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
      if (bestV < 0 || fieldGrad === undefined) return Math.sqrt(bestDist2);
      const ux: number = positions[3 * bestV]!;
      const uy: number = positions[3 * bestV + 1]!;
      const uz: number = positions[3 * bestV + 2]!;
      fieldGrad(ux, uy, uz, grad);
      const gLen: number = Math.hypot(grad[0]!, grad[1]!, grad[2]!);
      if (gLen <= 1e-12) return Math.sqrt(bestDist2);
      const nx: number = -grad[0]! / gLen;
      const ny: number = -grad[1]! / gLen;
      const nz: number = -grad[2]! / gLen;
      return (px - ux) * nx + (py - uy) * ny + (pz - uz) * nz;
    }

    // Its points answer from one search each, so it certifies no ball.
    return { open: false, refit, signedDistance, clears: (): boolean => false };
  };
}
