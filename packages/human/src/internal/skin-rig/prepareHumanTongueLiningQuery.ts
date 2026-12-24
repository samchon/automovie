import type { IAutoMovieSignedMeshQueryHit } from "@automovie/interface";

import type { IHumanTongueLiningQuery } from "./IHumanTongueLiningQuery";

/**
 * Prepare a fixed-topology open-sheet signed mesh query for the oral lining
 * whose vertex welding, edge manifoldness, vertex-fan topology and static
 * preorder BVH are built once at rest and refitted bottom-up in `O(F)` per
 * viseme directly over `Float64Array` posed coordinates.
 *
 * Executes the exact Bærentzen & Aanæs (2005) angle-weighted pseudonormal
 * signed distance, open-rim boundary classification and lowest-triangle
 * tie-breaking of `AutoMovieGeometryMeshInspectionOperations.createSignedMeshQuery(..., { boundary: "open" })`
 * with zero `Array.from` copies or per-viseme BVH/topology rebuilds.
 *
 * References: J. A. Bærentzen and H. Aanæs, "Signed distance computation
 * using the angle weighted pseudonormal", IEEE TVCG 11(3), 2005; Bullet
 * Physics `btGImpactBvh::refit` (`d3afe76132fc76b0f9b2359cbaef47a3766e7fbb`,
 * `src/BulletCollision/Gimpact/btGImpactBvh.cpp` L213-250, zlib); FCL
 * `BVHModel::updateRefitTree_bottomup` (`ae86ecde788086110f8a4cea54ae1949df8a21d3`,
 * `include/fcl/geometry/bvh/BVH_model-inl.h`, BSD-3-Clause).
 */
export function prepareHumanTongueLiningQuery(
  restPositions: ArrayLike<number>,
  indices: ArrayLike<number>,
  deferRefit: boolean = false,
  unsignedOnly: boolean = false,
): IHumanTongueLiningQuery {
  const topology: IOpenSheetTopology = buildOpenSheetTopology(
    restPositions,
    indices,
    unsignedOnly,
  );
  return instantiateOpenSheetQuery(topology, restPositions, deferRefit);
}

export namespace prepareHumanTongueLiningQuery {
  /**
   * Prepare a caller-owned immutable open-sheet topology factory so posed
   * queries share the welded topology and static preorder BVH with independent
   * refitted coordinate buffers and zero module-level caches.
   */
  export function factory(
    restPositions: ArrayLike<number>,
    indices: ArrayLike<number>,
  ): (positions: ArrayLike<number>) => IHumanTongueLiningQuery {
    const topology: IOpenSheetTopology = buildOpenSheetTopology(
      restPositions,
      indices,
    );
    return (positions: ArrayLike<number>): IHumanTongueLiningQuery =>
      instantiateOpenSheetQuery(topology, positions, false);
  }
}

function instantiateOpenSheetQuery(
  topology: IOpenSheetTopology,
  restPositions: ArrayLike<number>,
  deferRefit: boolean,
): IHumanTongueLiningQuery {
  const {
    unsignedOnly,
    vertexCount,
    triCount,
    weldedCount,
    edgeTotal,
    totalNodes,
    triSrc,
    triWelded,
    triEdge,
    isRimVertex,
    isRimEdge,
    order,
    nodeLeft,
    nodeRight,
    nodeStart,
    nodeCount,
  }: IOpenSheetTopology = topology;

  // Reusable per-pose geometric buffers refitted in O(F) per viseme.
  // Per-triangle layout (26 doubles):
  // [0..2] a, [3..5] b, [6..8] c, [9..11] ab, [12..14] ac,
  // [15..17] unit normal, [18] aa, [19] bb, [20] abac, [21] det,
  // [22..24] bc (c - b), [25] len2_bc
  const TRI_STRIDE: number = 26;
  const triData: Float64Array = new Float64Array(TRI_STRIDE * triCount);
  const triBounds: Float64Array = new Float64Array(6 * triCount);
  const leafTriBoundsF32: Float32Array = new Float32Array(6 * triCount);
  const nodeBounds: Float64Array = new Float64Array(6 * totalNodes);
  const nodeBoundsF32: Float32Array = new Float32Array(6 * totalNodes);
  const vertexNormalRaw: Float64Array = unsignedOnly
    ? new Float64Array(0)
    : new Float64Array(3 * weldedCount);
  const edgeNormalRaw: Float64Array = unsignedOnly
    ? new Float64Array(0)
    : new Float64Array(3 * edgeTotal);
  let stackNode: Int32Array = new Int32Array(128);
  let stackBound: Float64Array = new Float64Array(128);
  let recentTri: number = -1;
  let safeFiniteRoot: boolean = false;
  let refitVersion: number = 0;

  function ensureStack(need: number): void {
    if (need <= stackNode.length) return;
    let next: number = stackNode.length * 2;
    while (next < need) next *= 2;
    const nn: Int32Array = new Int32Array(next);
    nn.set(stackNode);
    stackNode = nn;
    const nb: Float64Array = new Float64Array(next);
    nb.set(stackBound);
    stackBound = nb;
  }

  function refit(positions: ArrayLike<number>): void {
    if (Math.floor(positions.length / 3) < vertexCount)
      throw new Error(
        `Signed mesh refit requires at least ${vertexCount} vertices, received ${Math.floor(positions.length / 3)}.`,
      );
    if (!unsignedOnly) {
      vertexNormalRaw.fill(0);
      edgeNormalRaw.fill(0);
    }
    recentTri = -1;
    ++refitVersion;

    for (let t: number = 0; t < triCount; ++t) {
      const base: number = 3 * t;
      const s0: number = triSrc[base]!;
      const s1: number = triSrc[base + 1]!;
      const s2: number = triSrc[base + 2]!;
      const ax: number = positions[3 * s0]!;
      const ay: number = positions[3 * s0 + 1]!;
      const az: number = positions[3 * s0 + 2]!;
      const bx: number = positions[3 * s1]!;
      const by: number = positions[3 * s1 + 1]!;
      const bz: number = positions[3 * s1 + 2]!;
      const cx: number = positions[3 * s2]!;
      const cy: number = positions[3 * s2 + 1]!;
      const cz: number = positions[3 * s2 + 2]!;

      const abx: number = bx - ax;
      const aby: number = by - ay;
      const abz: number = bz - az;
      const acx: number = cx - ax;
      const acy: number = cy - ay;
      const acz: number = cz - az;
      const bcx: number = cx - bx;
      const bcy: number = cy - by;
      const bcz: number = cz - bz;

      const cnx: number = aby * acz - abz * acy;
      const cny: number = abz * acx - abx * acz;
      const cnz: number = abx * acy - aby * acx;
      const nLen: number = Math.hypot(cnx, cny, cnz);
      const nx: number = nLen > 0 ? cnx / nLen : 0;
      const ny: number = nLen > 0 ? cny / nLen : 0;
      const nz: number = nLen > 0 ? cnz / nLen : 0;

      const aa: number = abx * abx + aby * aby + abz * abz;
      const bb: number = acx * acx + acy * acy + acz * acz;
      const abac: number = abx * acx + aby * acy + abz * acz;
      const spans: number = aa * bb;
      const shared: number = abac * abac;
      const det: number = spans - shared;
      // Detects arithmetic overflow in the triangle Gram determinant.
      if (
        spans === Infinity ||
        shared === Infinity ||
        det === Infinity ||
        det <= 0
      )
        throw new Error(
          `Signed mesh triangle arithmetic must have positive rank without overflow: triangle ${t}, determinant ${det}.`,
        );

      const len2BC: number = bcx * bcx + bcy * bcy + bcz * bcz;
      const dOff: number = TRI_STRIDE * t;
      triData[dOff] = ax;
      triData[dOff + 1] = ay;
      triData[dOff + 2] = az;
      triData[dOff + 3] = bx;
      triData[dOff + 4] = by;
      triData[dOff + 5] = bz;
      triData[dOff + 6] = cx;
      triData[dOff + 7] = cy;
      triData[dOff + 8] = cz;
      triData[dOff + 9] = abx;
      triData[dOff + 10] = aby;
      triData[dOff + 11] = abz;
      triData[dOff + 12] = acx;
      triData[dOff + 13] = acy;
      triData[dOff + 14] = acz;
      triData[dOff + 15] = nx;
      triData[dOff + 16] = ny;
      triData[dOff + 17] = nz;
      triData[dOff + 18] = aa;
      triData[dOff + 19] = bb;
      triData[dOff + 20] = abac;
      triData[dOff + 21] = det;
      triData[dOff + 22] = bcx;
      triData[dOff + 23] = bcy;
      triData[dOff + 24] = bcz;
      triData[dOff + 25] = len2BC;

      const bo: number = 6 * t;
      triBounds[bo] = ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx;
      triBounds[bo + 1] = ay < by ? (ay < cy ? ay : cy) : by < cy ? by : cy;
      triBounds[bo + 2] = az < bz ? (az < cz ? az : cz) : bz < cz ? bz : cz;
      triBounds[bo + 3] = ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx;
      triBounds[bo + 4] = ay > by ? (ay > cy ? ay : cy) : by > cy ? by : cy;
      triBounds[bo + 5] = az > bz ? (az > cz ? az : cz) : bz > cz ? bz : cz;

      if (!unsignedOnly) {
        // Angle-weighted vertex pseudonormals and edge pseudonormals using the
        // already-computed cross magnitude `nLen = ||ab x ac|| = ||bc x ba|| = ||ca x cb||`.
        const invAB: number = 1 / Math.sqrt(aa);
        const invAC: number = 1 / Math.sqrt(bb);
        const invBC: number = 1 / Math.sqrt(len2BC);
        const abbc: number = abx * bcx + aby * bcy + abz * bcz;
        const acbc: number = acx * bcx + acy * bcy + acz * bcz;
        const angle0: number = Math.atan2(
          nLen * invAB * invAC,
          abac * invAB * invAC,
        );
        const angle1: number = Math.atan2(
          nLen * invBC * invAB,
          -abbc * invBC * invAB,
        );
        const angle2: number = Math.atan2(
          nLen * invAC * invBC,
          acbc * invAC * invBC,
        );

        const w0Off: number = 3 * triWelded[base]!;
        vertexNormalRaw[w0Off] = vertexNormalRaw[w0Off]! + nx * angle0;
        vertexNormalRaw[w0Off + 1] = vertexNormalRaw[w0Off + 1]! + ny * angle0;
        vertexNormalRaw[w0Off + 2] = vertexNormalRaw[w0Off + 2]! + nz * angle0;
        const w1Off: number = 3 * triWelded[base + 1]!;
        vertexNormalRaw[w1Off] = vertexNormalRaw[w1Off]! + nx * angle1;
        vertexNormalRaw[w1Off + 1] = vertexNormalRaw[w1Off + 1]! + ny * angle1;
        vertexNormalRaw[w1Off + 2] = vertexNormalRaw[w1Off + 2]! + nz * angle1;
        const w2Off: number = 3 * triWelded[base + 2]!;
        vertexNormalRaw[w2Off] = vertexNormalRaw[w2Off]! + nx * angle2;
        vertexNormalRaw[w2Off + 1] = vertexNormalRaw[w2Off + 1]! + ny * angle2;
        vertexNormalRaw[w2Off + 2] = vertexNormalRaw[w2Off + 2]! + nz * angle2;

        const e0Off: number = 3 * triEdge[base]!;
        edgeNormalRaw[e0Off] = edgeNormalRaw[e0Off]! + nx;
        edgeNormalRaw[e0Off + 1] = edgeNormalRaw[e0Off + 1]! + ny;
        edgeNormalRaw[e0Off + 2] = edgeNormalRaw[e0Off + 2]! + nz;
        const e1Off: number = 3 * triEdge[base + 1]!;
        edgeNormalRaw[e1Off] = edgeNormalRaw[e1Off]! + nx;
        edgeNormalRaw[e1Off + 1] = edgeNormalRaw[e1Off + 1]! + ny;
        edgeNormalRaw[e1Off + 2] = edgeNormalRaw[e1Off + 2]! + nz;
        const e2Off: number = 3 * triEdge[base + 2]!;
        edgeNormalRaw[e2Off] = edgeNormalRaw[e2Off]! + nx;
        edgeNormalRaw[e2Off + 1] = edgeNormalRaw[e2Off + 1]! + ny;
        edgeNormalRaw[e2Off + 2] = edgeNormalRaw[e2Off + 2]! + nz;
      }
    }

    // Bottom-up BVH AABB refit in reverse preorder (Bullet GImpact).
    // Also pack conservative Float32 bounds (`>= 8 ulp32` margin) in sequential
    // leaf order for L1/L2-friendly pruning without false rejections.
    for (let id: number = totalNodes - 1; id >= 0; --id) {
      const bo: number = 6 * id;
      const c: number = nodeCount[id]!;
      if (c > 0) {
        const s: number = nodeStart[id]!;
        let minX: number = Infinity;
        let minY: number = Infinity;
        let minZ: number = Infinity;
        let maxX: number = -Infinity;
        let maxY: number = -Infinity;
        let maxZ: number = -Infinity;
        let minXf: number = Infinity;
        let minYf: number = Infinity;
        let minZf: number = Infinity;
        let maxXf: number = -Infinity;
        let maxYf: number = -Infinity;
        let maxZf: number = -Infinity;
        for (let k: number = s; k < s + c; ++k) {
          const to: number = 6 * order[k]!;
          const x0: number = triBounds[to]!;
          const y0: number = triBounds[to + 1]!;
          const z0: number = triBounds[to + 2]!;
          const x1: number = triBounds[to + 3]!;
          const y1: number = triBounds[to + 4]!;
          const z1: number = triBounds[to + 5]!;
          if (x0 < minX) minX = x0;
          if (y0 < minY) minY = y0;
          if (z0 < minZ) minZ = z0;
          if (x1 > maxX) maxX = x1;
          if (y1 > maxY) maxY = y1;
          if (z1 > maxZ) maxZ = z1;
          const x0f: number = Math.fround(x0 - (Math.abs(x0) * 1e-6 + 1e-6));
          const y0f: number = Math.fround(y0 - (Math.abs(y0) * 1e-6 + 1e-6));
          const z0f: number = Math.fround(z0 - (Math.abs(z0) * 1e-6 + 1e-6));
          const x1f: number = Math.fround(x1 + (Math.abs(x1) * 1e-6 + 1e-6));
          const y1f: number = Math.fround(y1 + (Math.abs(y1) * 1e-6 + 1e-6));
          const z1f: number = Math.fround(z1 + (Math.abs(z1) * 1e-6 + 1e-6));
          const lo: number = 6 * k;
          leafTriBoundsF32[lo] = x0f;
          leafTriBoundsF32[lo + 1] = y0f;
          leafTriBoundsF32[lo + 2] = z0f;
          leafTriBoundsF32[lo + 3] = x1f;
          leafTriBoundsF32[lo + 4] = y1f;
          leafTriBoundsF32[lo + 5] = z1f;
          if (x0f < minXf) minXf = x0f;
          if (y0f < minYf) minYf = y0f;
          if (z0f < minZf) minZf = z0f;
          if (x1f > maxXf) maxXf = x1f;
          if (y1f > maxYf) maxYf = y1f;
          if (z1f > maxZf) maxZf = z1f;
        }
        nodeBounds[bo] = minX;
        nodeBounds[bo + 1] = minY;
        nodeBounds[bo + 2] = minZ;
        nodeBounds[bo + 3] = maxX;
        nodeBounds[bo + 4] = maxY;
        nodeBounds[bo + 5] = maxZ;
        nodeBoundsF32[bo] = minXf;
        nodeBoundsF32[bo + 1] = minYf;
        nodeBoundsF32[bo + 2] = minZf;
        nodeBoundsF32[bo + 3] = maxXf;
        nodeBoundsF32[bo + 4] = maxYf;
        nodeBoundsF32[bo + 5] = maxZf;
      } else {
        const lb: number = 6 * nodeLeft[id]!;
        const rb: number = 6 * nodeRight[id]!;
        const l0: number = nodeBounds[lb]!;
        const r0: number = nodeBounds[rb]!;
        nodeBounds[bo] = l0 < r0 ? l0 : r0;
        const l1: number = nodeBounds[lb + 1]!;
        const r1: number = nodeBounds[rb + 1]!;
        nodeBounds[bo + 1] = l1 < r1 ? l1 : r1;
        const l2: number = nodeBounds[lb + 2]!;
        const r2: number = nodeBounds[rb + 2]!;
        nodeBounds[bo + 2] = l2 < r2 ? l2 : r2;
        const l3: number = nodeBounds[lb + 3]!;
        const r3: number = nodeBounds[rb + 3]!;
        nodeBounds[bo + 3] = l3 > r3 ? l3 : r3;
        const l4: number = nodeBounds[lb + 4]!;
        const r4: number = nodeBounds[rb + 4]!;
        nodeBounds[bo + 4] = l4 > r4 ? l4 : r4;
        const l5: number = nodeBounds[lb + 5]!;
        const r5: number = nodeBounds[rb + 5]!;
        nodeBounds[bo + 5] = l5 > r5 ? l5 : r5;
        const fl0: number = nodeBoundsF32[lb]!;
        const fr0: number = nodeBoundsF32[rb]!;
        nodeBoundsF32[bo] = fl0 < fr0 ? fl0 : fr0;
        const fl1: number = nodeBoundsF32[lb + 1]!;
        const fr1: number = nodeBoundsF32[rb + 1]!;
        nodeBoundsF32[bo + 1] = fl1 < fr1 ? fl1 : fr1;
        const fl2: number = nodeBoundsF32[lb + 2]!;
        const fr2: number = nodeBoundsF32[rb + 2]!;
        nodeBoundsF32[bo + 2] = fl2 < fr2 ? fl2 : fr2;
        const fl3: number = nodeBoundsF32[lb + 3]!;
        const fr3: number = nodeBoundsF32[rb + 3]!;
        nodeBoundsF32[bo + 3] = fl3 > fr3 ? fl3 : fr3;
        const fl4: number = nodeBoundsF32[lb + 4]!;
        const fr4: number = nodeBoundsF32[rb + 4]!;
        nodeBoundsF32[bo + 4] = fl4 > fr4 ? fl4 : fr4;
        const fl5: number = nodeBoundsF32[lb + 5]!;
        const fr5: number = nodeBoundsF32[rb + 5]!;
        nodeBoundsF32[bo + 5] = fl5 > fr5 ? fl5 : fr5;
      }
    }
    safeFiniteRoot =
      totalNodes > 0 &&
      nodeBounds[0]! > -1e140 &&
      nodeBounds[3]! < 1e140 &&
      nodeBounds[1]! > -1e140 &&
      nodeBounds[4]! < 1e140 &&
      nodeBounds[2]! > -1e140 &&
      nodeBounds[5]! < 1e140;
  }

  function boxDist2(
    bounds: Float64Array,
    index: number,
    px: number,
    py: number,
    pz: number,
  ): number {
    const bo: number = 6 * index;
    let d2: number = 0;
    const lx: number = bounds[bo]!;
    const hx: number = bounds[bo + 3]!;
    if (px < lx) {
      const dx: number = lx - px;
      d2 += dx * dx;
    } else if (px > hx) {
      const dx: number = px - hx;
      d2 += dx * dx;
    }
    const ly: number = bounds[bo + 1]!;
    const hy: number = bounds[bo + 4]!;
    if (py < ly) {
      const dy: number = ly - py;
      d2 += dy * dy;
    } else if (py > hy) {
      const dy: number = py - hy;
      d2 += dy * dy;
    }
    const lz: number = bounds[bo + 2]!;
    const hz: number = bounds[bo + 5]!;
    if (pz < lz) {
      const dz: number = lz - pz;
      d2 += dz * dz;
    } else if (pz > hz) {
      const dz: number = pz - hz;
      d2 += dz * dz;
    }
    return d2;
  }

  // Mutable per-query best state hoisted to avoid heap allocations per query.
  let bestDist2: number = Infinity;
  let bestTri: number = Infinity;
  let bestFeature: IAutoMovieSignedMeshQueryHit["feature"] = "face";
  let bestBoundary: boolean = false;
  let bestPx: number = 0;
  let bestPy: number = 0;
  let bestPz: number = 0;
  let bestNx: number = 0;
  let bestNy: number = 0;
  let bestNz: number = 0;
  let hasBest: boolean = false;

  function considerTriangle(
    t: number,
    px: number,
    py: number,
    pz: number,
  ): void {
    const dOff: number = TRI_STRIDE * t;
    const ax: number = triData[dOff]!;
    const ay: number = triData[dOff + 1]!;
    const az: number = triData[dOff + 2]!;
    const nx: number = triData[dOff + 15]!;
    const ny: number = triData[dOff + 16]!;
    const nz: number = triData[dOff + 17]!;
    const pax: number = px - ax;
    const pay: number = py - ay;
    const paz: number = pz - az;
    const offset: number = pax * nx + pay * ny + paz * nz;
    const offset2: number = offset * offset;
    // Every point on the triangle lies in its plane, so `d^2 >= offset^2`.
    // Guarded margin avoids dropping any exact boundary tie under FP rounding.
    if (offset2 > bestDist2 * (1 + 1e-12) + 1e-24) return;
    const qx: number = px - offset * nx;
    const qy: number = py - offset * ny;
    const qz: number = pz - offset * nz;
    const vx: number = qx - ax;
    const vy: number = qy - ay;
    const vz: number = qz - az;
    const abx: number = triData[dOff + 9]!;
    const aby: number = triData[dOff + 10]!;
    const abz: number = triData[dOff + 11]!;
    const acx: number = triData[dOff + 12]!;
    const acy: number = triData[dOff + 13]!;
    const acz: number = triData[dOff + 14]!;
    const dab: number = vx * abx + vy * aby + vz * abz;
    const dac: number = vx * acx + vy * acy + vz * acz;
    const aa: number = triData[dOff + 18]!;
    const bb: number = triData[dOff + 19]!;
    const abac: number = triData[dOff + 20]!;
    const det: number = triData[dOff + 21]!;
    const u: number = (dab * bb - dac * abac) / det;
    const w: number = (dac * aa - dab * abac) / det;
    if (u > 0 && w > 0 && u + w < 1) {
      if (offset2 < bestDist2 || (offset2 === bestDist2 && t < bestTri)) {
        bestDist2 = offset2;
        bestTri = t;
        bestPx = qx;
        bestPy = qy;
        bestPz = qz;
        if (needNormals) {
          bestFeature = "face";
          bestBoundary = false;
          bestNx = nx;
          bestNy = ny;
          bestNz = nz;
        }
        hasBest = true;
      }
      return;
    }

    // A segment that ends nearest returns its end vertex itself. Its start plus
    // the whole span can round off that vertex, and triangles sharing it would
    // then differ by a rounding step and tie by visiting order.
    const bx: number = triData[dOff + 3]!;
    const by: number = triData[dOff + 4]!;
    const bz: number = triData[dOff + 5]!;
    const cx: number = triData[dOff + 6]!;
    const cy: number = triData[dOff + 7]!;
    const cz: number = triData[dOff + 8]!;

    // Segment 0: a -> b
    const r0Raw: number = (pax * abx + pay * aby + paz * abz) / aa;
    const ratio0: number = r0Raw <= 0 ? 0 : r0Raw >= 1 ? 1 : r0Raw;
    let cpx: number = ratio0 === 1 ? bx : ax + ratio0 * abx;
    let cpy: number = ratio0 === 1 ? by : ay + ratio0 * aby;
    let cpz: number = ratio0 === 1 ? bz : az + ratio0 * abz;
    const d0x: number = px - cpx;
    const d0y: number = py - cpy;
    const d0z: number = pz - cpz;
    let nearest: number = d0x * d0x + d0y * d0y + d0z * d0z;
    let winSeg: number = 0;
    let winRatio: number = ratio0;

    // Segment 1: b -> c
    const bcx: number = triData[dOff + 22]!;
    const bcy: number = triData[dOff + 23]!;
    const bcz: number = triData[dOff + 24]!;
    const r1Raw: number =
      ((px - bx) * bcx + (py - by) * bcy + (pz - bz) * bcz) /
      triData[dOff + 25]!;
    const ratio1: number = r1Raw <= 0 ? 0 : r1Raw >= 1 ? 1 : r1Raw;
    const r1x: number = ratio1 === 1 ? cx : bx + ratio1 * bcx;
    const r1y: number = ratio1 === 1 ? cy : by + ratio1 * bcy;
    const r1z: number = ratio1 === 1 ? cz : bz + ratio1 * bcz;
    const d1x: number = px - r1x;
    const d1y: number = py - r1y;
    const d1z: number = pz - r1z;
    const d1: number = d1x * d1x + d1y * d1y + d1z * d1z;
    if (d1 < nearest) {
      nearest = d1;
      cpx = r1x;
      cpy = r1y;
      cpz = r1z;
      winSeg = 1;
      winRatio = ratio1;
    }

    // Segment 2: c -> a
    const cax: number = -acx;
    const cay: number = -acy;
    const caz: number = -acz;
    const r2Raw: number =
      ((px - cx) * cax + (py - cy) * cay + (pz - cz) * caz) / bb;
    const ratio2: number = r2Raw <= 0 ? 0 : r2Raw >= 1 ? 1 : r2Raw;
    const r2x: number = ratio2 === 1 ? ax : cx + ratio2 * cax;
    const r2y: number = ratio2 === 1 ? ay : cy + ratio2 * cay;
    const r2z: number = ratio2 === 1 ? az : cz + ratio2 * caz;
    const d2x: number = px - r2x;
    const d2y: number = py - r2y;
    const d2z: number = pz - r2z;
    const d2: number = d2x * d2x + d2y * d2y + d2z * d2z;
    if (d2 < nearest) {
      nearest = d2;
      cpx = r2x;
      cpy = r2y;
      cpz = r2z;
      winSeg = 2;
      winRatio = ratio2;
    }

    // Decode pseudonormal and rim flag only when this triangle beats `bestDist2`
    // and the caller needs signed normals.
    if (nearest < bestDist2 || (nearest === bestDist2 && t < bestTri)) {
      if (needNormals) {
        const base: number = 3 * t;
        let fnx: number;
        let fny: number;
        let fnz: number;
        let feature: IAutoMovieSignedMeshQueryHit["feature"];
        let boundary: boolean;
        if (winRatio === 0) {
          const wIdx: number = triWelded[base + winSeg]!;
          fnx = vertexNormalRaw[3 * wIdx]!;
          fny = vertexNormalRaw[3 * wIdx + 1]!;
          fnz = vertexNormalRaw[3 * wIdx + 2]!;
          feature = "vertex";
          boundary = isRimVertex[wIdx] === 1;
        } else if (winRatio === 1) {
          const wIdx: number = triWelded[base +
            (winSeg === 2 ? 0 : winSeg + 1)]!;
          fnx = vertexNormalRaw[3 * wIdx]!;
          fny = vertexNormalRaw[3 * wIdx + 1]!;
          fnz = vertexNormalRaw[3 * wIdx + 2]!;
          feature = "vertex";
          boundary = isRimVertex[wIdx] === 1;
        } else {
          const eIdx: number = triEdge[base + winSeg]!;
          fnx = edgeNormalRaw[3 * eIdx]!;
          fny = edgeNormalRaw[3 * eIdx + 1]!;
          fnz = edgeNormalRaw[3 * eIdx + 2]!;
          feature = "edge";
          boundary = isRimEdge[eIdx] === 1;
        }
        bestFeature = feature;
        bestBoundary = boundary;
        bestNx = fnx;
        bestNy = fny;
        bestNz = fnz;
      }
      bestDist2 = nearest;
      bestTri = t;
      bestPx = cpx;
      bestPy = cpy;
      bestPz = cpz;
      hasBest = true;
    }
  }

  // Initialize once on rest positions unless the caller defers to its first `refit`.
  if (!deferRefit) refit(restPositions);

  function searchNearest(px: number, py: number, pz: number): void {
    const ex: number = Math.max(
      Math.abs(px - nodeBounds[0]!),
      Math.abs(px - nodeBounds[3]!),
    );
    const ey: number = Math.max(
      Math.abs(py - nodeBounds[1]!),
      Math.abs(py - nodeBounds[4]!),
    );
    const ez: number = Math.max(
      Math.abs(pz - nodeBounds[2]!),
      Math.abs(pz - nodeBounds[5]!),
    );
    if (ex * ex + ey * ey + ez * ez === Infinity)
      throw new Error("Signed mesh query arithmetic must remain finite.");

    bestDist2 = Infinity;
    bestTri = Infinity;
    bestFeature = "face";
    bestBoundary = false;
    hasBest = false;
    const seed: number = recentTri;
    if (seed >= 0) considerTriangle(seed, px, py, pz);

    let top: number = 1;
    stackNode[0] = 0;
    stackBound[0] = boxDist2(nodeBounds, 0, px, py, pz);
    while (top > 0) {
      --top;
      if (stackBound[top]! > bestDist2) continue;
      const id: number = stackNode[top]!;
      const c: number = nodeCount[id]!;
      if (c > 0) {
        const end: number = nodeStart[id]! + c;
        for (let k: number = nodeStart[id]!; k < end; ++k) {
          const t: number = order[k]!;
          if (t === seed) continue;
          if (boxDist2(triBounds, t, px, py, pz) <= bestDist2)
            considerTriangle(t, px, py, pz);
        }
        continue;
      }
      const left: number = nodeLeft[id]!;
      const right: number = nodeRight[id]!;
      const dl: number = boxDist2(nodeBounds, left, px, py, pz);
      const dr: number = boxDist2(nodeBounds, right, px, py, pz);
      ensureStack(top + 2);
      if (dl <= dr) {
        if (dr <= bestDist2) {
          stackNode[top] = right;
          stackBound[top] = dr;
          ++top;
        }
        if (dl <= bestDist2) {
          stackNode[top] = left;
          stackBound[top] = dl;
          ++top;
        }
      } else {
        if (dl <= bestDist2) {
          stackNode[top] = left;
          stackBound[top] = dl;
          ++top;
        }
        if (dr <= bestDist2) {
          stackNode[top] = right;
          stackBound[top] = dr;
          ++top;
        }
      }
    }
  }

  let needNormals: boolean = true;

  function query(point: readonly number[]): IAutoMovieSignedMeshQueryHit {
    if (unsignedOnly)
      throw new Error("Unsigned mesh query does not support signed queries.");
    needNormals = true;
    if (point.length !== 3)
      throw new Error("Signed mesh queries require XYZ coordinates.");
    const px: number = point[0]!;
    const py: number = point[1]!;
    const pz: number = point[2]!;
    searchNearest(px, py, pz);

    const distance: number = Math.sqrt(bestDist2);
    const signedDistance: number =
      Math.sign(
        (px - bestPx) * bestNx +
          (py - bestPy) * bestNy +
          (pz - bestPz) * bestNz,
      ) * distance;
    // Detects arithmetic overflow in the squared surface distance.
    if (
      !hasBest ||
      distance === Infinity ||
      Math.abs(signedDistance) === Infinity
    )
      throw new Error("Signed mesh query arithmetic must remain finite.");

    recentTri = bestTri;
    const nLen: number = Math.hypot(bestNx, bestNy, bestNz);
    const normal: [number, number, number] =
      nLen > 0
        ? [bestNx * (1 / nLen), bestNy * (1 / nLen), bestNz * (1 / nLen)]
        : [0, 0, 0];
    return {
      point: [bestPx, bestPy, bestPz],
      normal,
      distance,
      signedDistance,
      triangle: bestTri,
      feature: bestFeature,
      boundary: bestBoundary,
    };
  }

  function isAdmissible(
    px: number,
    py: number,
    pz: number,
    clearance: number,
  ): boolean {
    if (unsignedOnly)
      throw new Error("Unsigned mesh query does not support signed admissibility.");
    needNormals = true;
    searchNearest(px, py, pz);
    const distance: number = Math.sqrt(bestDist2);
    const signedDistance: number =
      Math.sign(
        (px - bestPx) * bestNx +
          (py - bestPy) * bestNy +
          (pz - bestPz) * bestNz,
      ) * distance;
    // Detects arithmetic overflow in the squared surface distance.
    if (
      !hasBest ||
      distance === Infinity ||
      Math.abs(signedDistance) === Infinity
    )
      throw new Error("Signed mesh query arithmetic must remain finite.");
    recentTri = bestTri;
    return bestBoundary || signedDistance >= clearance;
  }

  function faces(
    t: number,
    facing: IHumanTongueLiningQuery.IFacing | undefined,
  ): boolean {
    if (facing === undefined) return true;
    const o: number = TRI_STRIDE * t + 15;
    const { normal, cosine }: IHumanTongueLiningQuery.IFacing = facing;
    return (
      triData[o]! * normal[0]! +
        triData[o + 1]! * normal[1]! +
        triData[o + 2]! * normal[2]! >=
      cosine
    );
  }

  function queryWithin(
    px: number,
    py: number,
    pz: number,
    maxDistance: number,
    outNormal?: Float64Array,
    outNearest?: IHumanTongueLiningQuery.INearest,
    facing?: IHumanTongueLiningQuery.IFacing,
  ): number {
    if (outNormal !== undefined && unsignedOnly)
      throw new Error("Unsigned mesh query cannot return pseudonormals.");
    needNormals = outNormal !== undefined;
    if (maxDistance < 0) return Infinity;
    if (
      !(
        safeFiniteRoot &&
        px > -1e140 &&
        px < 1e140 &&
        py > -1e140 &&
        py < 1e140 &&
        pz > -1e140 &&
        pz < 1e140
      )
    ) {
      const ex: number = Math.max(
        Math.abs(px - nodeBounds[0]!),
        Math.abs(px - nodeBounds[3]!),
      );
      const ey: number = Math.max(
        Math.abs(py - nodeBounds[1]!),
        Math.abs(py - nodeBounds[4]!),
      );
      const ez: number = Math.max(
        Math.abs(pz - nodeBounds[2]!),
        Math.abs(pz - nodeBounds[5]!),
      );
      if (ex * ex + ey * ey + ez * ez === Infinity)
        throw new Error("Signed mesh query arithmetic must remain finite.");
    }

    const bounded: boolean = maxDistance < Infinity;
    const guarded: number = bounded ? maxDistance + 1e-12 : Infinity;
    bestDist2 = bounded ? guarded * guarded : Infinity;
    bestTri = Infinity;
    bestFeature = "face";
    bestBoundary = false;
    hasBest = false;
    const seed: number = recentTri;
    if (
      seed >= 0 &&
      (!bounded || boxDist2(triBounds, seed, px, py, pz) <= bestDist2) &&
      faces(seed, facing)
    )
      considerTriangle(seed, px, py, pz);

    const rootDx: number =
      px < nodeBounds[0]!
        ? nodeBounds[0]! - px
        : px > nodeBounds[3]!
          ? px - nodeBounds[3]!
          : 0;
    const rootDy: number =
      py < nodeBounds[1]!
        ? nodeBounds[1]! - py
        : py > nodeBounds[4]!
          ? py - nodeBounds[4]!
          : 0;
    const rootDz: number =
      pz < nodeBounds[2]!
        ? nodeBounds[2]! - pz
        : pz > nodeBounds[5]!
          ? pz - nodeBounds[5]!
          : 0;
    const rootDist2: number =
      rootDx * rootDx + rootDy * rootDy + rootDz * rootDz;
    if (rootDist2 <= bestDist2) {
      let top: number = 1;
      stackNode[0] = 0;
      stackBound[0] = rootDist2;
      while (top > 0) {
        --top;
        if (stackBound[top]! > bestDist2) continue;
        const id: number = stackNode[top]!;
        const c: number = nodeCount[id]!;
        if (c > 0) {
          const start: number = nodeStart[id]!;
          const end: number = start + c;
          for (
            let k: number = start, bo: number = 6 *
            start;
            k < end;
            ++k, bo += 6
          ) {
            const t: number = order[k]!;
            if (t === seed) continue;
            const lx: number = leafTriBoundsF32[bo]!;
            const hx: number = leafTriBoundsF32[bo + 3]!;
            const dx: number = px < lx ? lx - px : px > hx ? px - hx : 0;
            let d2: number = dx * dx;
            if (d2 > bestDist2) continue;
            const ly: number = leafTriBoundsF32[bo + 1]!;
            const hy: number = leafTriBoundsF32[bo + 4]!;
            const dy: number = py < ly ? ly - py : py > hy ? py - hy : 0;
            d2 += dy * dy;
            if (d2 > bestDist2) continue;
            const lz: number = leafTriBoundsF32[bo + 2]!;
            const hz: number = leafTriBoundsF32[bo + 5]!;
            const dz: number = pz < lz ? lz - pz : pz > hz ? pz - hz : 0;
            if (d2 + dz * dz <= bestDist2 && faces(t, facing))
              considerTriangle(t, px, py, pz);
          }
          continue;
        }
        const left: number = id + 1;
        const right: number = nodeRight[id]!;
        const lb: number = 6 * left;
        const llx: number = nodeBoundsF32[lb]!;
        const lhx: number = nodeBoundsF32[lb + 3]!;
        const ldx: number = px < llx ? llx - px : px > lhx ? px - lhx : 0;
        let dl: number = ldx * ldx;
        if (dl <= bestDist2) {
          const lly: number = nodeBoundsF32[lb + 1]!;
          const lhy: number = nodeBoundsF32[lb + 4]!;
          const ldy: number = py < lly ? lly - py : py > lhy ? py - lhy : 0;
          dl += ldy * ldy;
          if (dl <= bestDist2) {
            const llz: number = nodeBoundsF32[lb + 2]!;
            const lhz: number = nodeBoundsF32[lb + 5]!;
            const ldz: number = pz < llz ? llz - pz : pz > lhz ? pz - lhz : 0;
            dl += ldz * ldz;
          }
        }

        const rb: number = 6 * right;
        const rlx: number = nodeBoundsF32[rb]!;
        const rhx: number = nodeBoundsF32[rb + 3]!;
        const rdx: number = px < rlx ? rlx - px : px > rhx ? px - rhx : 0;
        let dr: number = rdx * rdx;
        if (dr <= bestDist2) {
          const rly: number = nodeBoundsF32[rb + 1]!;
          const rhy: number = nodeBoundsF32[rb + 4]!;
          const rdy: number = py < rly ? rly - py : py > rhy ? py - rhy : 0;
          dr += rdy * rdy;
          if (dr <= bestDist2) {
            const rlz: number = nodeBoundsF32[rb + 2]!;
            const rhz: number = nodeBoundsF32[rb + 5]!;
            const rdz: number = pz < rlz ? rlz - pz : pz > rhz ? pz - rhz : 0;
            dr += rdz * rdz;
          }
        }

        if (top + 2 > stackNode.length) ensureStack(top + 2);
        if (dl <= dr) {
          if (dr <= bestDist2) {
            stackNode[top] = right;
            stackBound[top] = dr;
            ++top;
          }
          if (dl <= bestDist2) {
            stackNode[top] = left;
            stackBound[top] = dl;
            ++top;
          }
        } else {
          if (dl <= bestDist2) {
            stackNode[top] = left;
            stackBound[top] = dl;
            ++top;
          }
          if (dr <= bestDist2) {
            stackNode[top] = right;
            stackBound[top] = dr;
            ++top;
          }
        }
      }
    }

    if (!hasBest) return Infinity;
    const distance: number = Math.sqrt(bestDist2);
    // Detects arithmetic overflow in the squared surface distance.
    if (distance === Infinity)
      throw new Error("Signed mesh query arithmetic must remain finite.");
    if (distance > maxDistance) return Infinity;

    recentTri = bestTri;
    if (outNearest !== undefined) {
      outNearest.triangle = bestTri;
      outNearest.point[0] = bestPx;
      outNearest.point[1] = bestPy;
      outNearest.point[2] = bestPz;
    }
    if (outNormal !== undefined) {
      const nLen: number = Math.hypot(bestNx, bestNy, bestNz);
      if (nLen > 0) {
        const invN: number = 1 / nLen;
        outNormal[0] = bestNx * invN;
        outNormal[1] = bestNy * invN;
        outNormal[2] = bestNz * invN;
      } else {
        outNormal[0] = 0;
        outNormal[1] = 0;
        outNormal[2] = 0;
      }
    }
    return distance;
  }

  function pointTriangleDist2(
    t: number,
    px: number,
    py: number,
    pz: number,
  ): number {
    const dOff: number = TRI_STRIDE * t;
    const ax: number = triData[dOff]!;
    const ay: number = triData[dOff + 1]!;
    const az: number = triData[dOff + 2]!;
    const nx: number = triData[dOff + 15]!;
    const ny: number = triData[dOff + 16]!;
    const nz: number = triData[dOff + 17]!;
    const pax: number = px - ax;
    const pay: number = py - ay;
    const paz: number = pz - az;
    const offset: number = pax * nx + pay * ny + paz * nz;
    const offset2: number = offset * offset;
    const qx: number = px - offset * nx;
    const qy: number = py - offset * ny;
    const qz: number = pz - offset * nz;
    const vx: number = qx - ax;
    const vy: number = qy - ay;
    const vz: number = qz - az;
    const abx: number = triData[dOff + 9]!;
    const aby: number = triData[dOff + 10]!;
    const abz: number = triData[dOff + 11]!;
    const acx: number = triData[dOff + 12]!;
    const acy: number = triData[dOff + 13]!;
    const acz: number = triData[dOff + 14]!;
    const dab: number = vx * abx + vy * aby + vz * abz;
    const dac: number = vx * acx + vy * acy + vz * acz;
    const aa: number = triData[dOff + 18]!;
    const bb: number = triData[dOff + 19]!;
    const abac: number = triData[dOff + 20]!;
    const det: number = triData[dOff + 21]!;
    const u: number = (dab * bb - dac * abac) / det;
    const w: number = (dac * aa - dab * abac) / det;
    if (u > 0 && w > 0 && u + w < 1) return offset2;

    const r0Raw: number = (pax * abx + pay * aby + paz * abz) / aa;
    const ratio0: number = r0Raw <= 0 ? 0 : r0Raw >= 1 ? 1 : r0Raw;
    const d0x: number = px - (ax + ratio0 * abx);
    const d0y: number = py - (ay + ratio0 * aby);
    const d0z: number = pz - (az + ratio0 * abz);
    let nearest: number = d0x * d0x + d0y * d0y + d0z * d0z;

    const bx: number = triData[dOff + 3]!;
    const by: number = triData[dOff + 4]!;
    const bz: number = triData[dOff + 5]!;
    const bcx: number = triData[dOff + 22]!;
    const bcy: number = triData[dOff + 23]!;
    const bcz: number = triData[dOff + 24]!;
    const r1Raw: number =
      ((px - bx) * bcx + (py - by) * bcy + (pz - bz) * bcz) /
      triData[dOff + 25]!;
    const ratio1: number = r1Raw <= 0 ? 0 : r1Raw >= 1 ? 1 : r1Raw;
    const d1x: number = px - (bx + ratio1 * bcx);
    const d1y: number = py - (by + ratio1 * bcy);
    const d1z: number = pz - (bz + ratio1 * bcz);
    const d1: number = d1x * d1x + d1y * d1y + d1z * d1z;
    if (d1 < nearest) nearest = d1;

    const cx: number = triData[dOff + 6]!;
    const cy: number = triData[dOff + 7]!;
    const cz: number = triData[dOff + 8]!;
    const cax: number = -acx;
    const cay: number = -acy;
    const caz: number = -acz;
    const r2Raw: number =
      ((px - cx) * cax + (py - cy) * cay + (pz - cz) * caz) / bb;
    const ratio2: number = r2Raw <= 0 ? 0 : r2Raw >= 1 ? 1 : r2Raw;
    const d2x: number = px - (cx + ratio2 * cax);
    const d2y: number = py - (cy + ratio2 * cay);
    const d2z: number = pz - (cz + ratio2 * caz);
    const d2: number = d2x * d2x + d2y * d2y + d2z * d2z;
    return d2 < nearest ? d2 : nearest;
  }

  function prepareReachedQuery(
    triReached: Uint8Array,
  ): (
    px: number,
    py: number,
    pz: number,
    outNearest: IHumanTongueLiningQuery.INearest,
  ) => number {
    const nodeHasReached: Uint8Array = new Uint8Array(totalNodes);
    const reachedNodeBoundsF32: Float32Array = new Float32Array(6 * totalNodes);
    let builtVersion: number = -1;
    let lastUnreachedTri: number = -1;

    function rebuildReachedBounds(): void {
      builtVersion = refitVersion;
      lastUnreachedTri = -1;
      for (let id: number = totalNodes - 1; id >= 0; --id) {
        const bo: number = 6 * id;
        const c: number = nodeCount[id]!;
        if (c > 0) {
          const s: number = nodeStart[id]!;
          let any: number = 0;
          let minX: number = Infinity;
          let minY: number = Infinity;
          let minZ: number = Infinity;
          let maxX: number = -Infinity;
          let maxY: number = -Infinity;
          let maxZ: number = -Infinity;
          for (let k: number = s; k < s + c; ++k) {
            if (triReached[order[k]!] === 0) continue;
            any = 1;
            const lo: number = 6 * k;
            const x0: number = leafTriBoundsF32[lo]!;
            const y0: number = leafTriBoundsF32[lo + 1]!;
            const z0: number = leafTriBoundsF32[lo + 2]!;
            const x1: number = leafTriBoundsF32[lo + 3]!;
            const y1: number = leafTriBoundsF32[lo + 4]!;
            const z1: number = leafTriBoundsF32[lo + 5]!;
            if (x0 < minX) minX = x0;
            if (y0 < minY) minY = y0;
            if (z0 < minZ) minZ = z0;
            if (x1 > maxX) maxX = x1;
            if (y1 > maxY) maxY = y1;
            if (z1 > maxZ) maxZ = z1;
          }
          nodeHasReached[id] = any;
          if (any === 1) {
            reachedNodeBoundsF32[bo] = minX;
            reachedNodeBoundsF32[bo + 1] = minY;
            reachedNodeBoundsF32[bo + 2] = minZ;
            reachedNodeBoundsF32[bo + 3] = maxX;
            reachedNodeBoundsF32[bo + 4] = maxY;
            reachedNodeBoundsF32[bo + 5] = maxZ;
          }
        } else {
          const left: number = id + 1;
          const right: number = nodeRight[id]!;
          const lh: number = nodeHasReached[left]!;
          const rh: number = nodeHasReached[right]!;
          if (lh === 1 && rh === 1) {
            nodeHasReached[id] = 1;
            const lb: number = 6 * left;
            const rb: number = 6 * right;
            const l0: number = reachedNodeBoundsF32[lb]!;
            const r0: number = reachedNodeBoundsF32[rb]!;
            reachedNodeBoundsF32[bo] = l0 < r0 ? l0 : r0;
            const l1: number = reachedNodeBoundsF32[lb + 1]!;
            const r1: number = reachedNodeBoundsF32[rb + 1]!;
            reachedNodeBoundsF32[bo + 1] = l1 < r1 ? l1 : r1;
            const l2: number = reachedNodeBoundsF32[lb + 2]!;
            const r2: number = reachedNodeBoundsF32[rb + 2]!;
            reachedNodeBoundsF32[bo + 2] = l2 < r2 ? l2 : r2;
            const l3: number = reachedNodeBoundsF32[lb + 3]!;
            const r3: number = reachedNodeBoundsF32[rb + 3]!;
            reachedNodeBoundsF32[bo + 3] = l3 > r3 ? l3 : r3;
            const l4: number = reachedNodeBoundsF32[lb + 4]!;
            const r4: number = reachedNodeBoundsF32[rb + 4]!;
            reachedNodeBoundsF32[bo + 4] = l4 > r4 ? l4 : r4;
            const l5: number = reachedNodeBoundsF32[lb + 5]!;
            const r5: number = reachedNodeBoundsF32[rb + 5]!;
            reachedNodeBoundsF32[bo + 5] = l5 > r5 ? l5 : r5;
          } else if (lh === 1) {
            nodeHasReached[id] = 1;
            const lb: number = 6 * left;
            reachedNodeBoundsF32[bo] = reachedNodeBoundsF32[lb]!;
            reachedNodeBoundsF32[bo + 1] = reachedNodeBoundsF32[lb + 1]!;
            reachedNodeBoundsF32[bo + 2] = reachedNodeBoundsF32[lb + 2]!;
            reachedNodeBoundsF32[bo + 3] = reachedNodeBoundsF32[lb + 3]!;
            reachedNodeBoundsF32[bo + 4] = reachedNodeBoundsF32[lb + 4]!;
            reachedNodeBoundsF32[bo + 5] = reachedNodeBoundsF32[lb + 5]!;
          } else if (rh === 1) {
            nodeHasReached[id] = 1;
            const rb: number = 6 * right;
            reachedNodeBoundsF32[bo] = reachedNodeBoundsF32[rb]!;
            reachedNodeBoundsF32[bo + 1] = reachedNodeBoundsF32[rb + 1]!;
            reachedNodeBoundsF32[bo + 2] = reachedNodeBoundsF32[rb + 2]!;
            reachedNodeBoundsF32[bo + 3] = reachedNodeBoundsF32[rb + 3]!;
            reachedNodeBoundsF32[bo + 4] = reachedNodeBoundsF32[rb + 4]!;
            reachedNodeBoundsF32[bo + 5] = reachedNodeBoundsF32[rb + 5]!;
          } else {
            nodeHasReached[id] = 0;
          }
        }
      }
    }

    rebuildReachedBounds();

    return (
      px: number,
      py: number,
      pz: number,
      outNearest: IHumanTongueLiningQuery.INearest,
    ): number => {
      if (builtVersion !== refitVersion) rebuildReachedBounds();
      if (
        safeFiniteRoot &&
        px > -1e140 &&
        px < 1e140 &&
        py > -1e140 &&
        py < 1e140 &&
        pz > -1e140 &&
        pz < 1e140
      ) {
        if (totalNodes === 0 || nodeHasReached[0] === 0) return Infinity;
        if (lastUnreachedTri >= 0) {
          const d2Witness: number = pointTriangleDist2(
            lastUnreachedTri,
            px,
            py,
            pz,
          );
          const limit2: number = d2Witness * (1 + 1e-12) + 1e-24;
          const rlx: number = reachedNodeBoundsF32[0]!;
          const rhx: number = reachedNodeBoundsF32[3]!;
          const rdx: number = px < rlx ? rlx - px : px > rhx ? px - rhx : 0;
          let rootD2: number = rdx * rdx;
          if (rootD2 > limit2) return Infinity;
          const rly: number = reachedNodeBoundsF32[1]!;
          const rhy: number = reachedNodeBoundsF32[4]!;
          const rdy: number = py < rly ? rly - py : py > rhy ? py - rhy : 0;
          rootD2 += rdy * rdy;
          if (rootD2 > limit2) return Infinity;
          const rlz: number = reachedNodeBoundsF32[2]!;
          const rhz: number = reachedNodeBoundsF32[5]!;
          const rdz: number = pz < rlz ? rlz - pz : pz > rhz ? pz - rhz : 0;
          rootD2 += rdz * rdz;
          if (rootD2 > limit2) return Infinity;

          // Reached-only BVH existence check: if no reached triangle lies within
          // `limit2` of `(px, py, pz)`, no reached triangle can beat or tie
          // `lastUnreachedTri`, so the true global nearest triangle is unreached.
          let reachedClose: boolean = false;
          let top: number = 1;
          stackNode[0] = 0;
          stackBound[0] = rootD2;
          while (top > 0) {
            --top;
            if (stackBound[top]! > limit2) continue;
            const id: number = stackNode[top]!;
            const c: number = nodeCount[id]!;
            if (c > 0) {
              const start: number = nodeStart[id]!;
              const end: number = start + c;
              for (
                let k: number = start, bo: number = 6 * start;
                k < end;
                ++k, bo += 6
              ) {
                const t: number = order[k]!;
                if (triReached[t] === 0) continue;
                const lx: number = leafTriBoundsF32[bo]!;
                const hx: number = leafTriBoundsF32[bo + 3]!;
                const dx: number = px < lx ? lx - px : px > hx ? px - hx : 0;
                let d2: number = dx * dx;
                if (d2 > limit2) continue;
                const ly: number = leafTriBoundsF32[bo + 1]!;
                const hy: number = leafTriBoundsF32[bo + 4]!;
                const dy: number = py < ly ? ly - py : py > hy ? py - hy : 0;
                d2 += dy * dy;
                if (d2 > limit2) continue;
                const lz: number = leafTriBoundsF32[bo + 2]!;
                const hz: number = leafTriBoundsF32[bo + 5]!;
                const dz: number = pz < lz ? lz - pz : pz > hz ? pz - hz : 0;
                if (
                  d2 + dz * dz <= limit2 &&
                  pointTriangleDist2(t, px, py, pz) <= limit2
                ) {
                  reachedClose = true;
                  break;
                }
              }
              if (reachedClose) break;
              continue;
            }
            const left: number = id + 1;
            const right: number = nodeRight[id]!;
            const hasLeft: boolean = nodeHasReached[left] === 1;
            const hasRight: boolean = nodeHasReached[right] === 1;
            if (top + 2 > stackNode.length) ensureStack(top + 2);
            if (hasLeft && hasRight) {
              const lb: number = 6 * left;
              const llx: number = reachedNodeBoundsF32[lb]!;
              const lhx: number = reachedNodeBoundsF32[lb + 3]!;
              const ldx: number =
                px < llx ? llx - px : px > lhx ? px - lhx : 0;
              let dl: number = ldx * ldx;
              if (dl <= limit2) {
                const lly: number = reachedNodeBoundsF32[lb + 1]!;
                const lhy: number = reachedNodeBoundsF32[lb + 4]!;
                const ldy: number =
                  py < lly ? lly - py : py > lhy ? py - lhy : 0;
                dl += ldy * ldy;
                if (dl <= limit2) {
                  const llz: number = reachedNodeBoundsF32[lb + 2]!;
                  const lhz: number = reachedNodeBoundsF32[lb + 5]!;
                  const ldz: number =
                    pz < llz ? llz - pz : pz > lhz ? pz - lhz : 0;
                  dl += ldz * ldz;
                }
              }
              const rb: number = 6 * right;
              const rlx2: number = reachedNodeBoundsF32[rb]!;
              const rhx2: number = reachedNodeBoundsF32[rb + 3]!;
              const rdx2: number =
                px < rlx2 ? rlx2 - px : px > rhx2 ? px - rhx2 : 0;
              let dr: number = rdx2 * rdx2;
              if (dr <= limit2) {
                const rly2: number = reachedNodeBoundsF32[rb + 1]!;
                const rhy2: number = reachedNodeBoundsF32[rb + 4]!;
                const rdy2: number =
                  py < rly2 ? rly2 - py : py > rhy2 ? py - rhy2 : 0;
                dr += rdy2 * rdy2;
                if (dr <= limit2) {
                  const rlz2: number = reachedNodeBoundsF32[rb + 2]!;
                  const rhz2: number = reachedNodeBoundsF32[rb + 5]!;
                  const rdz2: number =
                    pz < rlz2 ? rlz2 - pz : pz > rhz2 ? pz - rhz2 : 0;
                  dr += rdz2 * rdz2;
                }
              }
              if (dl <= dr) {
                if (dr <= limit2) {
                  stackNode[top] = right;
                  stackBound[top] = dr;
                  ++top;
                }
                if (dl <= limit2) {
                  stackNode[top] = left;
                  stackBound[top] = dl;
                  ++top;
                }
              } else {
                if (dl <= limit2) {
                  stackNode[top] = left;
                  stackBound[top] = dl;
                  ++top;
                }
                if (dr <= limit2) {
                  stackNode[top] = right;
                  stackBound[top] = dr;
                  ++top;
                }
              }
            } else if (hasLeft || hasRight) {
              const child: number = hasLeft ? left : right;
              const cb: number = 6 * child;
              const clx: number = reachedNodeBoundsF32[cb]!;
              const chx: number = reachedNodeBoundsF32[cb + 3]!;
              const cdx: number =
                px < clx ? clx - px : px > chx ? px - chx : 0;
              let dc: number = cdx * cdx;
              if (dc <= limit2) {
                const cly: number = reachedNodeBoundsF32[cb + 1]!;
                const chy: number = reachedNodeBoundsF32[cb + 4]!;
                const cdy: number =
                  py < cly ? cly - py : py > chy ? py - chy : 0;
                dc += cdy * cdy;
                if (dc <= limit2) {
                  const clz: number = reachedNodeBoundsF32[cb + 2]!;
                  const chz: number = reachedNodeBoundsF32[cb + 5]!;
                  const cdz: number =
                    pz < clz ? clz - pz : pz > chz ? pz - chz : 0;
                  dc += cdz * cdz;
                  if (dc <= limit2) {
                    stackNode[top] = child;
                    stackBound[top] = dc;
                    ++top;
                  }
                }
              }
            }
          }
          if (!reachedClose) return Infinity;
        }
      }
      const dist: number = queryWithin(
        px,
        py,
        pz,
        Infinity,
        undefined,
        outNearest,
      );
      if (dist === Infinity) return Infinity;
      if (triReached[outNearest.triangle] === 0) {
        lastUnreachedTri = outNearest.triangle;
        return Infinity;
      }
      lastUnreachedTri = -1;
      return dist;
    };
  }

  return { refit, query, isAdmissible, queryWithin, prepareReachedQuery };
}

/**
 * Immutable topology-only open-sheet mesh data (exact vertex weld, manifold
 * rim flags and static preorder BVH structure), reusable across refits of any
 * smoothly warped realization of the same source mesh.
 */
interface IOpenSheetTopology {
  readonly unsignedOnly: boolean;
  readonly vertexCount: number;
  readonly triCount: number;
  readonly weldedCount: number;
  readonly edgeTotal: number;
  readonly totalNodes: number;
  readonly triSrc: Int32Array;
  readonly triWelded: Int32Array;
  readonly triEdge: Int32Array;
  readonly isRimVertex: Uint8Array;
  readonly isRimEdge: Uint8Array;
  readonly order: Int32Array;
  readonly nodeLeft: Int32Array;
  readonly nodeRight: Int32Array;
  readonly nodeStart: Int32Array;
  readonly nodeCount: Int32Array;
}

function buildOpenSheetTopology(
  restPositions: ArrayLike<number>,
  indices: ArrayLike<number>,
  unsignedOnly: boolean = false,
): IOpenSheetTopology {
  const triCount: number = Math.floor(indices.length / 3);
  if (triCount === 0)
    throw new Error("Signed mesh queries need a nonempty surface.");
  const vertexCount: number = Math.floor(restPositions.length / 3);

  const triSrc: Int32Array = new Int32Array(3 * triCount);
  const restCentroids: Float64Array = new Float64Array(3 * triCount);
  let weldedCount: number = 0;
  let edgeTotal: number = 0;
  let triWelded: Int32Array;
  let triEdge: Int32Array;
  let isRimVertex: Uint8Array;
  let isRimEdge: Uint8Array;

  if (unsignedOnly) {
    triWelded = new Int32Array(0);
    triEdge = new Int32Array(0);
    isRimVertex = new Uint8Array(0);
    isRimEdge = new Uint8Array(0);
    for (let t: number = 0; t < triCount; ++t) {
      const base: number = 3 * t;
      const s0: number = indices[base]!;
      const s1: number = indices[base + 1]!;
      const s2: number = indices[base + 2]!;
      if (
        s0 < 0 ||
        s0 >= vertexCount ||
        s1 < 0 ||
        s1 >= vertexCount ||
        s2 < 0 ||
        s2 >= vertexCount
      )
        throw new Error(
          `Signed mesh triangle ${t} references out-of-range vertex (${s0}, ${s1}, ${s2}) for ${vertexCount} vertices.`,
        );
      triSrc[base] = s0;
      triSrc[base + 1] = s1;
      triSrc[base + 2] = s2;
      const x0: number = restPositions[3 * s0]!;
      const y0: number = restPositions[3 * s0 + 1]!;
      const z0: number = restPositions[3 * s0 + 2]!;
      const x1: number = restPositions[3 * s1]!;
      const y1: number = restPositions[3 * s1 + 1]!;
      const z1: number = restPositions[3 * s1 + 2]!;
      const x2: number = restPositions[3 * s2]!;
      const y2: number = restPositions[3 * s2 + 1]!;
      const z2: number = restPositions[3 * s2 + 2]!;
      const loX: number = x0 < x1 ? (x0 < x2 ? x0 : x2) : x1 < x2 ? x1 : x2;
      const loY: number = y0 < y1 ? (y0 < y2 ? y0 : y2) : y1 < y2 ? y1 : y2;
      const loZ: number = z0 < z1 ? (z0 < z2 ? z0 : z2) : z1 < z2 ? z1 : z2;
      const hiX: number = x0 > x1 ? (x0 > x2 ? x0 : x2) : x1 > x2 ? x1 : x2;
      const hiY: number = y0 > y1 ? (y0 > y2 ? y0 : y2) : y1 > y2 ? y1 : y2;
      const hiZ: number = z0 > z1 ? (z0 > z2 ? z0 : z2) : z1 > z2 ? z1 : z2;
      restCentroids[base] = 0.5 * (loX + hiX);
      restCentroids[base + 1] = 0.5 * (loY + hiY);
      restCentroids[base + 2] = 0.5 * (loZ + hiZ);
    }
  } else {
    // Weld exact rest coordinates into canonical vertex identities without string keys.
    const f64View: Float64Array = new Float64Array(1);
    const i32View: Int32Array = new Int32Array(f64View.buffer);
    function hashDouble(v: number): number {
      f64View[0] = v === 0 ? 0 : v;
      return Math.imul(i32View[0]!, 0x9e3779b1) ^
        Math.imul(i32View[1]!, 0x85ebca6b);
    }
    function hashPoint(x: number, y: number, z: number): number {
      return (
        Math.imul(hashDouble(x), 73856093) ^
        Math.imul(hashDouble(y), 19349663) ^
        Math.imul(hashDouble(z), 83492791)
      );
    }

    let vCap: number = 16;
    while (vCap < vertexCount * 2) vCap <<= 1;
    const vMask: number = vCap - 1;
    let vSlots: Int32Array = new Int32Array(vCap).fill(-1);
    const weldedX: Float64Array = new Float64Array(vertexCount);
    const weldedY: Float64Array = new Float64Array(vertexCount);
    const weldedZ: Float64Array = new Float64Array(vertexCount);
    const vertexToWelded: Int32Array = new Int32Array(vertexCount);

    for (let v: number = 0; v < vertexCount; ++v) {
      const x: number = restPositions[3 * v]!;
      const y: number = restPositions[3 * v + 1]!;
      const z: number = restPositions[3 * v + 2]!;
      let slot: number = hashPoint(x, y, z) & vMask;
      for (;;) {
        const id: number = vSlots[slot]!;
        if (id === -1) {
          const nid: number = weldedCount++;
          weldedX[nid] = x;
          weldedY[nid] = y;
          weldedZ[nid] = z;
          vSlots[slot] = nid;
          vertexToWelded[v] = nid;
          break;
        }
        if (weldedX[id] === x && weldedY[id] === y && weldedZ[id] === z) {
          vertexToWelded[v] = id;
          break;
        }
        slot = (slot + 1) & vMask;
      }
    }
    vSlots = new Int32Array(0);

    // Build static triangle corner table, undirected edge table and link checks once.
    triWelded = new Int32Array(3 * triCount);
    triEdge = new Int32Array(3 * triCount);
    let eCap: number = 16;
    while (eCap < triCount * 4) eCap <<= 1;
    let eMask: number = eCap - 1;
    let eSlots: Int32Array = new Int32Array(eCap).fill(-1);
    let eArrCap: number = Math.max(16, triCount * 2);
    let edgeLow: Int32Array = new Int32Array(eArrCap);
    let edgeHigh: Int32Array = new Int32Array(eArrCap);
    let edgeCountArr: Int32Array = new Int32Array(eArrCap);
    let edgeBalance: Int32Array = new Int32Array(eArrCap);

    function hash2(u: number, v: number): number {
      return Math.imul(u, 0x9e3779b1) ^ Math.imul(v, 0x85ebca6b);
    }
    function growEdges(need: number): void {
      const next: number = Math.max(need, eArrCap * 2);
      const nl: Int32Array = new Int32Array(next);
      nl.set(edgeLow);
      edgeLow = nl;
      const nh: Int32Array = new Int32Array(next);
      nh.set(edgeHigh);
      edgeHigh = nh;
      const nc: Int32Array = new Int32Array(next);
      nc.set(edgeCountArr);
      edgeCountArr = nc;
      const nb: Int32Array = new Int32Array(next);
      nb.set(edgeBalance);
      edgeBalance = nb;
      eArrCap = next;
    }
    function rehashEdges(): void {
      eCap <<= 1;
      eMask = eCap - 1;
      eSlots = new Int32Array(eCap).fill(-1);
      for (let id: number = 0; id < edgeTotal; ++id) {
        let slot: number = hash2(edgeLow[id]!, edgeHigh[id]!) & eMask;
        while (eSlots[slot] !== -1) slot = (slot + 1) & eMask;
        eSlots[slot] = id;
      }
    }
    function registerEdge(from: number, to: number): number {
      const lo: number = from < to ? from : to;
      const hi: number = from < to ? to : from;
      const sign: number = from < to ? 1 : -1;
      if (edgeTotal * 2 >= eCap) rehashEdges();
      let slot: number = hash2(lo, hi) & eMask;
      for (;;) {
        const id: number = eSlots[slot]!;
        if (id === -1) {
          const nid: number = edgeTotal++;
          if (nid >= eArrCap) growEdges(nid + 1);
          edgeLow[nid] = lo;
          edgeHigh[nid] = hi;
          edgeCountArr[nid] = 1;
          edgeBalance[nid] = sign;
          eSlots[slot] = nid;
          return nid;
        }
        if (edgeLow[id] === lo && edgeHigh[id] === hi) {
          edgeCountArr[id] = edgeCountArr[id]! + 1;
          edgeBalance[id] = edgeBalance[id]! + sign;
          return id;
        }
        slot = (slot + 1) & eMask;
      }
    }

    const vTriCount: Int32Array = new Int32Array(weldedCount);
    for (let t: number = 0; t < triCount; ++t) {
      const base: number = 3 * t;
      const s0: number = indices[base]!;
      const s1: number = indices[base + 1]!;
      const s2: number = indices[base + 2]!;
      if (
        s0 < 0 ||
        s0 >= vertexCount ||
        s1 < 0 ||
        s1 >= vertexCount ||
        s2 < 0 ||
        s2 >= vertexCount
      )
        throw new Error(
          `Signed mesh triangle ${t} references out-of-range vertex (${s0}, ${s1}, ${s2}) for ${vertexCount} vertices.`,
        );
      const w0: number = vertexToWelded[s0]!;
      const w1: number = vertexToWelded[s1]!;
      const w2: number = vertexToWelded[s2]!;
      triSrc[base] = s0;
      triSrc[base + 1] = s1;
      triSrc[base + 2] = s2;
      triWelded[base] = w0;
      triWelded[base + 1] = w1;
      triWelded[base + 2] = w2;
      triEdge[base] = registerEdge(w0, w1);
      triEdge[base + 1] = registerEdge(w1, w2);
      triEdge[base + 2] = registerEdge(w2, w0);
      vTriCount[w0] = vTriCount[w0]! + 1;
      vTriCount[w1] = vTriCount[w1]! + 1;
      vTriCount[w2] = vTriCount[w2]! + 1;

      const x0: number = restPositions[3 * s0]!;
      const y0: number = restPositions[3 * s0 + 1]!;
      const z0: number = restPositions[3 * s0 + 2]!;
      const x1: number = restPositions[3 * s1]!;
      const y1: number = restPositions[3 * s1 + 1]!;
      const z1: number = restPositions[3 * s1 + 2]!;
      const x2: number = restPositions[3 * s2]!;
      const y2: number = restPositions[3 * s2 + 1]!;
      const z2: number = restPositions[3 * s2 + 2]!;
      const loX: number = x0 < x1 ? (x0 < x2 ? x0 : x2) : x1 < x2 ? x1 : x2;
      const loY: number = y0 < y1 ? (y0 < y2 ? y0 : y2) : y1 < y2 ? y1 : y2;
      const loZ: number = z0 < z1 ? (z0 < z2 ? z0 : z2) : z1 < z2 ? z1 : z2;
      const hiX: number = x0 > x1 ? (x0 > x2 ? x0 : x2) : x1 > x2 ? x1 : x2;
      const hiY: number = y0 > y1 ? (y0 > y2 ? y0 : y2) : y1 > y2 ? y1 : y2;
      const hiZ: number = z0 > z1 ? (z0 > z2 ? z0 : z2) : z1 > z2 ? z1 : z2;
      restCentroids[base] = 0.5 * (loX + hiX);
      restCentroids[base + 1] = 0.5 * (loY + hiY);
      restCentroids[base + 2] = 0.5 * (loZ + hiZ);
    }
    eSlots = new Int32Array(0);

    isRimVertex = new Uint8Array(weldedCount);
    isRimEdge = new Uint8Array(edgeTotal);
    for (let e: number = 0; e < edgeTotal; ++e) {
      const cnt: number = edgeCountArr[e]!;
      const bal: number = edgeBalance[e]!;
      if (cnt > 2 || (cnt === 2 && bal !== 0))
        throw new Error(
          "Signed sheet queries require singly or oppositely paired edges.",
        );
      if (cnt === 1) {
        isRimEdge[e] = 1;
        isRimVertex[edgeLow[e]!] = 1;
        isRimVertex[edgeHigh[e]!] = 1;
      }
    }
    // Verify single-fan manifoldness at every welded vertex in O(F) flat CSR
    // with union-find over each vertex's opposite link edges (zero Map/Set).
    const vTriStarts: Int32Array = new Int32Array(weldedCount + 1);
    for (let w: number = 0; w < weldedCount; ++w)
      vTriStarts[w + 1] = vTriStarts[w]! + vTriCount[w]!;
    const vTriCursor: Int32Array = vTriStarts.slice(0, weldedCount);
    const linkU: Int32Array = new Int32Array(3 * triCount);
    const linkV: Int32Array = new Int32Array(3 * triCount);
    for (let t: number = 0; t < triCount; ++t) {
      const base: number = 3 * t;
      const w0: number = triWelded[base]!;
      const w1: number = triWelded[base + 1]!;
      const w2: number = triWelded[base + 2]!;
      const p0: number = vTriCursor[w0]!;
      vTriCursor[w0] = p0 + 1;
      linkU[p0] = w1;
      linkV[p0] = w2;
      const p1: number = vTriCursor[w1]!;
      vTriCursor[w1] = p1 + 1;
      linkU[p1] = w2;
      linkV[p1] = w0;
      const p2: number = vTriCursor[w2]!;
      vTriCursor[w2] = p2 + 1;
      linkU[p2] = w0;
      linkV[p2] = w1;
    }
    const linkParent: Int32Array = new Int32Array(weldedCount);
    const linkStamp: Int32Array = new Int32Array(weldedCount);
    for (let w: number = 0; w < weldedCount; ++w) {
      const start: number = vTriStarts[w]!;
      const end: number = vTriStarts[w + 1]!;
      if (start === end) continue;
      const mark: number = w + 1;
      let distinct: number = 0;
      let unions: number = 0;
      for (let e: number = start; e < end; ++e) {
        let u: number = linkU[e]!;
        if (linkStamp[u] !== mark) {
          linkStamp[u] = mark;
          linkParent[u] = u;
          ++distinct;
        } else {
          while (linkParent[u] !== u) {
            linkParent[u] = linkParent[linkParent[u]!]!;
            u = linkParent[u]!;
          }
        }
        let v: number = linkV[e]!;
        if (linkStamp[v] !== mark) {
          linkStamp[v] = mark;
          linkParent[v] = v;
          ++distinct;
        } else {
          while (linkParent[v] !== v) {
            linkParent[v] = linkParent[linkParent[v]!]!;
            v = linkParent[v]!;
          }
        }
        if (u !== v) {
          linkParent[u] = v;
          ++unions;
        }
      }
      if (unions !== distinct - 1)
        throw new Error(
          "A signed mesh vertex cannot join disconnected surface fans.",
        );
    }
  }

  // Build static flat preorder BVH once over rest bounds (longest-axis midpoint).
  const LEAF_LIMIT: number = 8;
  const order: Int32Array = new Int32Array(triCount);
  for (let t: number = 0; t < triCount; ++t) order[t] = t;
  let nodeCap: number = Math.max(16, triCount);
  let nodeLeft: Int32Array = new Int32Array(nodeCap);
  let nodeRight: Int32Array = new Int32Array(nodeCap);
  let nodeStart: Int32Array = new Int32Array(nodeCap);
  let nodeCount: Int32Array = new Int32Array(nodeCap);
  let totalNodes: number = 0;

  function allocNode(): number {
    if (totalNodes === nodeCap) {
      const nextCap: number = nodeCap * 2;
      const nl: Int32Array = new Int32Array(nextCap);
      nl.set(nodeLeft);
      nodeLeft = nl;
      const nr: Int32Array = new Int32Array(nextCap);
      nr.set(nodeRight);
      nodeRight = nr;
      const ns: Int32Array = new Int32Array(nextCap);
      ns.set(nodeStart);
      nodeStart = ns;
      const nc: Int32Array = new Int32Array(nextCap);
      nc.set(nodeCount);
      nodeCount = nc;
      nodeCap = nextCap;
    }
    const id: number = totalNodes++;
    nodeLeft[id] = -1;
    nodeRight[id] = -1;
    return id;
  }

  let bCap: number = 128;
  let bStart: Int32Array = new Int32Array(bCap);
  let bLen: Int32Array = new Int32Array(bCap);
  let bParent: Int32Array = new Int32Array(bCap);
  let bSide: Uint8Array = new Uint8Array(bCap);
  let bTop: number = 1;
  bStart[0] = 0;
  bLen[0] = triCount;
  bParent[0] = -1;
  bSide[0] = 0;

  while (bTop > 0) {
    --bTop;
    const s: number = bStart[bTop]!;
    const c: number = bLen[bTop]!;
    const parent: number = bParent[bTop]!;
    const side: number = bSide[bTop]!;
    const id: number = allocNode();
    if (parent >= 0) {
      if (side === 0) nodeLeft[parent] = id;
      else nodeRight[parent] = id;
    }
    if (c <= LEAF_LIMIT) {
      nodeStart[id] = s;
      nodeCount[id] = c;
      continue;
    }
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    const end: number = s + c;
    for (let i: number = s; i < end; ++i) {
      const co: number = 3 * order[i]!;
      const cx: number = restCentroids[co]!;
      const cy: number = restCentroids[co + 1]!;
      const cz: number = restCentroids[co + 2]!;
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
    let j: number = end - 1;
    while (i <= j) {
      if (restCentroids[3 * order[i]! + axis]! < mid) {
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
    nodeStart[id] = s;
    nodeCount[id] = 0;
    if (bTop + 2 > bCap) {
      const nextCap: number = bCap * 2;
      const ns: Int32Array = new Int32Array(nextCap);
      ns.set(bStart);
      bStart = ns;
      const nl: Int32Array = new Int32Array(nextCap);
      nl.set(bLen);
      bLen = nl;
      const np: Int32Array = new Int32Array(nextCap);
      np.set(bParent);
      bParent = np;
      const nd: Uint8Array = new Uint8Array(nextCap);
      nd.set(bSide);
      bSide = nd;
      bCap = nextCap;
    }
    bStart[bTop] = s + leftCount;
    bLen[bTop] = c - leftCount;
    bParent[bTop] = id;
    bSide[bTop] = 1;
    ++bTop;
    bStart[bTop] = s;
    bLen[bTop] = leftCount;
    bParent[bTop] = id;
    bSide[bTop] = 0;
    ++bTop;
  }

  return {
    unsignedOnly,
    vertexCount,
    triCount,
    weldedCount,
    edgeTotal,
    totalNodes,
    triSrc,
    triWelded,
    triEdge,
    isRimVertex,
    isRimEdge,
    order,
    nodeLeft: nodeLeft.subarray(0, totalNodes),
    nodeRight: nodeRight.subarray(0, totalNodes),
    nodeStart: nodeStart.subarray(0, totalNodes),
    nodeCount: nodeCount.subarray(0, totalNodes),
  };
}
