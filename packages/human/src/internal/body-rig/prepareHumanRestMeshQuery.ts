import type { IHumanRestMeshQuery } from "./IHumanRestMeshQuery";

/**
 * Build one flat typed-array BVH over a rest skin mesh to accelerate both
 * watertight `(1, 1, 1)` parity inside checks (`isInsideHumanSkin`) and
 * nearest-hit Möller-Trumbore ray casts (`castHumanSkinRay`).
 *
 * Uses a flat preorder static AABB hierarchy (`pbrt-v3` `13d871faae`,
 * `src/accelerators/bvh.cpp` L640-700, BSD-2-Clause), conservative slab
 * inflation (`libigl` `fef4d6da6a`,
 * `include/igl/eytzinger_aabb_ray_intersection.cpp` L40-89, MPL-2.0) so
 * grazing edge/corner rays are never falsely culled, and the verbatim
 * Woop-Benthin-Wald (JCGT 2013) and Möller-Trumbore (1997) leaf tests.
 * Because XOR parity and strict minimum distance are order-insensitive, every
 * query matches the brute-force scans bit for bit.
 */
export function prepareHumanRestMeshQuery(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): IHumanRestMeshQuery {
  const triCount: number = Math.floor(indices.length / 3);
  if (triCount === 0) {
    return {
      isInside(): boolean {
        return false;
      },
      cast(): number {
        return Infinity;
      },
    };
  }

  const LEAF_LIMIT: number = 16;
  const RELEPS: number = 1024 * Number.EPSILON;
  const TSLACK: number = 8 * Number.EPSILON;
  const TINY: number = 1e-12;

  // Precompute triangle centroids and rest bounds once.
  const centroids: Float64Array = new Float64Array(3 * triCount);
  const primBounds: Float64Array = new Float64Array(6 * triCount);
  const order: Int32Array = new Int32Array(triCount);
  for (let t: number = 0; t < triCount; ++t) {
    order[t] = t;
    const iBase: number = 3 * t;
    const a: number = 3 * indices[iBase]!;
    const b: number = 3 * indices[iBase + 1]!;
    const c: number = 3 * indices[iBase + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const bx: number = positions[b]!;
    const by: number = positions[b + 1]!;
    const bz: number = positions[b + 2]!;
    const cx: number = positions[c]!;
    const cy: number = positions[c + 1]!;
    const cz: number = positions[c + 2]!;
    const minX: number = ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx;
    const maxX: number = ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx;
    const minY: number = ay < by ? (ay < cy ? ay : cy) : by < cy ? by : cy;
    const maxY: number = ay > by ? (ay > cy ? ay : cy) : by > cy ? by : cy;
    const minZ: number = az < bz ? (az < cz ? az : cz) : bz < cz ? bz : cz;
    const maxZ: number = az > bz ? (az > cz ? az : cz) : bz > cz ? bz : cz;
    const bo: number = 6 * t;
    primBounds[bo] = minX;
    primBounds[bo + 1] = minY;
    primBounds[bo + 2] = minZ;
    primBounds[bo + 3] = maxX;
    primBounds[bo + 4] = maxY;
    primBounds[bo + 5] = maxZ;
    centroids[iBase] = 0.5 * (minX + maxX);
    centroids[iBase + 1] = 0.5 * (minY + maxY);
    centroids[iBase + 2] = 0.5 * (minZ + maxZ);
  }

  // Iterative preorder BVH construction into flat typed arrays.
  let nodeCap: number = Math.max(16, triCount);
  let nodeLeft: Int32Array = new Int32Array(nodeCap);
  let nodeRight: Int32Array = new Int32Array(nodeCap);
  let nodeStart: Int32Array = new Int32Array(nodeCap);
  let nodeCount: Int32Array = new Int32Array(nodeCap);
  let totalNodes: number = 0;

  function allocNode(): number {
    if (totalNodes === nodeCap) {
      const nextCap: number = nodeCap * 2;
      const nLeft: Int32Array = new Int32Array(nextCap);
      nLeft.set(nodeLeft);
      nodeLeft = nLeft;
      const nRight: Int32Array = new Int32Array(nextCap);
      nRight.set(nodeRight);
      nodeRight = nRight;
      const nStart: Int32Array = new Int32Array(nextCap);
      nStart.set(nodeStart);
      nodeStart = nStart;
      const nCount: Int32Array = new Int32Array(nextCap);
      nCount.set(nodeCount);
      nodeCount = nCount;
      nodeCap = nextCap;
    }
    const id: number = totalNodes++;
    nodeLeft[id] = -1;
    nodeRight[id] = -1;
    return id;
  }

  let bStackCap: number = 128;
  let bStart: Int32Array = new Int32Array(bStackCap);
  let bLen: Int32Array = new Int32Array(bStackCap);
  let bParent: Int32Array = new Int32Array(bStackCap);
  let bSide: Uint8Array = new Uint8Array(bStackCap);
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
      const p: number = 3 * order[i]!;
      const cx: number = centroids[p]!;
      const cy: number = centroids[p + 1]!;
      const cz: number = centroids[p + 2]!;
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
    nodeStart[id] = s;
    nodeCount[id] = 0;
    if (bTop + 2 > bStackCap) {
      const nextCap: number = bStackCap * 2;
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
      bStackCap = nextCap;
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

  // Reorder triangle vertex indices in leaf order for contiguous traversal reads.
  const triA: Int32Array = new Int32Array(triCount);
  const triB: Int32Array = new Int32Array(triCount);
  const triC: Int32Array = new Int32Array(triCount);
  for (let k: number = 0; k < triCount; ++k) {
    const tBase: number = 3 * order[k]!;
    triA[k] = 3 * indices[tBase]!;
    triB[k] = 3 * indices[tBase + 1]!;
    triC[k] = 3 * indices[tBase + 2]!;
  }

  // Compute node AABBs bottom-up in reverse preorder.
  const nodeBounds: Float64Array = new Float64Array(6 * totalNodes);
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
      for (let k: number = s; k < s + c; ++k) {
        const po: number = 6 * order[k]!;
        const x0: number = primBounds[po]!;
        const y0: number = primBounds[po + 1]!;
        const z0: number = primBounds[po + 2]!;
        const x1: number = primBounds[po + 3]!;
        const y1: number = primBounds[po + 4]!;
        const z1: number = primBounds[po + 5]!;
        if (x0 < minX) minX = x0;
        if (y0 < minY) minY = y0;
        if (z0 < minZ) minZ = z0;
        if (x1 > maxX) maxX = x1;
        if (y1 > maxY) maxY = y1;
        if (z1 > maxZ) maxZ = z1;
      }
      nodeBounds[bo] = minX;
      nodeBounds[bo + 1] = minY;
      nodeBounds[bo + 2] = minZ;
      nodeBounds[bo + 3] = maxX;
      nodeBounds[bo + 4] = maxY;
      nodeBounds[bo + 5] = maxZ;
    } else {
      const lb: number = 6 * nodeLeft[id]!;
      const rb: number = 6 * nodeRight[id]!;
      nodeBounds[bo] =
        nodeBounds[lb]! < nodeBounds[rb]! ? nodeBounds[lb]! : nodeBounds[rb]!;
      nodeBounds[bo + 1] =
        nodeBounds[lb + 1]! < nodeBounds[rb + 1]!
          ? nodeBounds[lb + 1]!
          : nodeBounds[rb + 1]!;
      nodeBounds[bo + 2] =
        nodeBounds[lb + 2]! < nodeBounds[rb + 2]!
          ? nodeBounds[lb + 2]!
          : nodeBounds[rb + 2]!;
      nodeBounds[bo + 3] =
        nodeBounds[lb + 3]! > nodeBounds[rb + 3]!
          ? nodeBounds[lb + 3]!
          : nodeBounds[rb + 3]!;
      nodeBounds[bo + 4] =
        nodeBounds[lb + 4]! > nodeBounds[rb + 4]!
          ? nodeBounds[lb + 4]!
          : nodeBounds[rb + 4]!;
      nodeBounds[bo + 5] =
        nodeBounds[lb + 5]! > nodeBounds[rb + 5]!
          ? nodeBounds[lb + 5]!
          : nodeBounds[rb + 5]!;
    }
  }

  let stackNode: Int32Array = new Int32Array(128);
  let stackNear: Float64Array = new Float64Array(128);

  function ensureStack(need: number): void {
    if (need <= stackNode.length) return;
    let next: number = stackNode.length * 2;
    while (next < need) next *= 2;
    const nn: Int32Array = new Int32Array(next);
    nn.set(stackNode);
    stackNode = nn;
    const nt: Float64Array = new Float64Array(next);
    nt.set(stackNear);
    stackNear = nt;
  }

  /** Conservative slab hit test for the fixed positive `(1, 1, 1)` parity ray. */
  function hitsParityBox(
    node: number,
    ox: number,
    oy: number,
    oz: number,
  ): boolean {
    const bo: number = 6 * node;
    const lx: number = nodeBounds[bo]!;
    const ly: number = nodeBounds[bo + 1]!;
    const lz: number = nodeBounds[bo + 2]!;
    const hx: number = nodeBounds[bo + 3]!;
    const hy: number = nodeBounds[bo + 4]!;
    const hz: number = nodeBounds[bo + 5]!;
    const ex: number = RELEPS * (Math.abs(lx) +
      Math.abs(hx) +
      (hx -
      lx)) +
      TINY;
    const ey: number = RELEPS * (Math.abs(ly) +
      Math.abs(hy) +
      (hy -
      ly)) +
      TINY;
    const ez: number = RELEPS * (Math.abs(lz) +
      Math.abs(hz) +
      (hz -
      lz)) +
      TINY;
    const t0x: number = lx - ex - ox;
    const t1x: number = hx + ex - ox;
    const t0y: number = ly - ey - oy;
    const t1y: number = hy + ey - oy;
    const t0z: number = lz - ez - oz;
    const t1z: number = hz + ez - oz;
    let t0: number = 0;
    if (t0x > t0) t0 = t0x;
    if (t0y > t0) t0 = t0y;
    if (t0z > t0) t0 = t0z;
    let t1: number = t1x < t1y ? t1x : t1y;
    if (t1z < t1) t1 = t1z;
    return t0 <= t1;
  }

  /** Conservative slab hit test returning lower bound `tnear`, or `Infinity` on miss. */
  function rayBoxNear(
    node: number,
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    invX: number,
    invY: number,
    invZ: number,
    best: number,
  ): number {
    const bo: number = 6 * node;
    let t0: number = 0;
    let t1: number = Number.isFinite(best)
      ? best + TSLACK * Math.abs(best) + TINY
      : Infinity;

    // X axis
    const lx: number = nodeBounds[bo]!;
    const hx: number = nodeBounds[bo + 3]!;
    const ex: number = RELEPS * (Math.abs(lx) +
      Math.abs(hx) +
      (hx -
      lx)) +
      TINY;
    const Lx: number = lx - ex;
    const Hx: number = hx + ex;
    if (dx === 0) {
      if (ox < Lx || ox > Hx) return Infinity;
    } else if (Number.isFinite(invX)) {
      let ta: number = (Lx - ox) * invX;
      let tb: number = (Hx - ox) * invX;
      if (Number.isFinite(ta) && Number.isFinite(tb)) {
        if (ta > tb) {
          const tmp: number = ta;
          ta = tb;
          tb = tmp;
        }
        ta -= TSLACK * Math.abs(ta) + TINY;
        tb += TSLACK * Math.abs(tb) + TINY;
        if (ta > t0) t0 = ta;
        if (tb < t1) t1 = tb;
        if (t0 > t1) return Infinity;
      }
    }

    // Y axis
    const ly: number = nodeBounds[bo + 1]!;
    const hy: number = nodeBounds[bo + 4]!;
    const ey: number = RELEPS * (Math.abs(ly) +
      Math.abs(hy) +
      (hy -
      ly)) +
      TINY;
    const Ly: number = ly - ey;
    const Hy: number = hy + ey;
    if (dy === 0) {
      if (oy < Ly || oy > Hy) return Infinity;
    } else if (Number.isFinite(invY)) {
      let ta: number = (Ly - oy) * invY;
      let tb: number = (Hy - oy) * invY;
      if (Number.isFinite(ta) && Number.isFinite(tb)) {
        if (ta > tb) {
          const tmp: number = ta;
          ta = tb;
          tb = tmp;
        }
        ta -= TSLACK * Math.abs(ta) + TINY;
        tb += TSLACK * Math.abs(tb) + TINY;
        if (ta > t0) t0 = ta;
        if (tb < t1) t1 = tb;
        if (t0 > t1) return Infinity;
      }
    }

    // Z axis
    const lz: number = nodeBounds[bo + 2]!;
    const hz: number = nodeBounds[bo + 5]!;
    const ez: number = RELEPS * (Math.abs(lz) +
      Math.abs(hz) +
      (hz -
      lz)) +
      TINY;
    const Lz: number = lz - ez;
    const Hz: number = hz + ez;
    if (dz === 0) {
      if (oz < Lz || oz > Hz) return Infinity;
    } else if (Number.isFinite(invZ)) {
      let ta: number = (Lz - oz) * invZ;
      let tb: number = (Hz - oz) * invZ;
      if (Number.isFinite(ta) && Number.isFinite(tb)) {
        if (ta > tb) {
          const tmp: number = ta;
          ta = tb;
          tb = tmp;
        }
        ta -= TSLACK * Math.abs(ta) + TINY;
        tb += TSLACK * Math.abs(tb) + TINY;
        if (ta > t0) t0 = ta;
        if (tb < t1) t1 = tb;
        if (t0 > t1) return Infinity;
      }
    }

    return t0;
  }

  return {
    isInside(point: readonly [number, number, number]): boolean {
      const ox: number = point[0];
      const oy: number = point[1];
      const oz: number = point[2];
      if (!hitsParityBox(0, ox, oy, oz)) return false;
      let inside: boolean = false;
      let top: number = 1;
      stackNode[0] = 0;
      while (top > 0) {
        --top;
        const id: number = stackNode[top]!;
        const c: number = nodeCount[id]!;
        if (c > 0) {
          const end: number = nodeStart[id]! + c;
          for (let k: number = nodeStart[id]!; k < end; ++k) {
            const a: number = triA[k]!;
            const b: number = triB[k]!;
            const ci: number = triC[k]!;
            const ax: number = positions[a]! - ox;
            const bx: number = positions[b]! - ox;
            const cx: number = positions[ci]! - ox;
            if (ax <= 0 && bx <= 0 && cx <= 0) continue;
            const ay: number = positions[a + 1]! - oy - ax;
            const by: number = positions[b + 1]! - oy - bx;
            const cy: number = positions[ci + 1]! - oy - cx;
            if ((ay > 0 && by > 0 && cy > 0) || (ay < 0 && by < 0 && cy < 0))
              continue;
            const az: number = positions[a + 2]! - oz - ax;
            const bz: number = positions[b + 2]! - oz - bx;
            const cz: number = positions[ci + 2]! - oz - cx;
            const u: number = by * cz - bz * cy;
            const v: number = cy * az - cz * ay;
            const w: number = ay * bz - az * by;
            const orientation: number = Math.sign(u + v + w);
            if (orientation === 0) continue;
            if (
              u * orientation < 0 ||
              v * orientation < 0 ||
              w * orientation < 0
            )
              continue;
            if (u === 0 && (bz === cz ? cy - by : bz - cz) * orientation <= 0)
              continue;
            if (v === 0 && (cz === az ? ay - cy : cz - az) * orientation <= 0)
              continue;
            if (w === 0 && (az === bz ? by - ay : az - bz) * orientation <= 0)
              continue;
            if ((u * ax + v * bx + w * cx) * orientation > 0) inside = !inside;
          }
          continue;
        }
        ensureStack(top + 2);
        const right: number = nodeRight[id]!;
        if (hitsParityBox(right, ox, oy, oz)) stackNode[top++] = right;
        const left: number = nodeLeft[id]!;
        if (hitsParityBox(left, ox, oy, oz)) stackNode[top++] = left;
      }
      return inside;
    },

    cast(
      origin: readonly [number, number, number],
      direction: readonly [number, number, number],
    ): number {
      const ox: number = origin[0];
      const oy: number = origin[1];
      const oz: number = origin[2];
      const dx: number = direction[0];
      const dy: number = direction[1];
      const dz: number = direction[2];
      const invX: number = dx === 0 ? Infinity : 1 / dx;
      const invY: number = dy === 0 ? Infinity : 1 / dy;
      const invZ: number = dz === 0 ? Infinity : 1 / dz;
      const rootNear: number = rayBoxNear(
        0,
        ox,
        oy,
        oz,
        dx,
        dy,
        dz,
        invX,
        invY,
        invZ,
        Infinity,
      );
      if (rootNear === Infinity) return Infinity;
      let best: number = Infinity;
      let top: number = 1;
      stackNode[0] = 0;
      stackNear[0] = rootNear;
      while (top > 0) {
        --top;
        if (
          Number.isFinite(best) &&
          stackNear[top]! > best + TSLACK * Math.abs(best) + TINY
        )
          continue;
        const id: number = stackNode[top]!;
        const c: number = nodeCount[id]!;
        if (c > 0) {
          const end: number = nodeStart[id]! + c;
          for (let k: number = nodeStart[id]!; k < end; ++k) {
            const a: number = triA[k]!;
            const b: number = triB[k]!;
            const ci: number = triC[k]!;
            const ax: number = positions[a]!;
            const ay: number = positions[a + 1]!;
            const az: number = positions[a + 2]!;
            const e1x: number = positions[b]! - ax;
            const e1y: number = positions[b + 1]! - ay;
            const e1z: number = positions[b + 2]! - az;
            const e2x: number = positions[ci]! - ax;
            const e2y: number = positions[ci + 1]! - ay;
            const e2z: number = positions[ci + 2]! - az;
            const px: number = dy * e2z - dz * e2y;
            const py: number = dz * e2x - dx * e2z;
            const pz: number = dx * e2y - dy * e2x;
            const det: number = e1x * px + e1y * py + e1z * pz;
            if (Math.abs(det) < 1e-18) continue;
            const inv: number = 1 / det;
            const tx: number = ox - ax;
            const ty: number = oy - ay;
            const tz: number = oz - az;
            const u: number = (tx * px + ty * py + tz * pz) * inv;
            if (u < 0 || u > 1) continue;
            const qx: number = ty * e1z - tz * e1y;
            const qy: number = tz * e1x - tx * e1z;
            const qz: number = tx * e1y - ty * e1x;
            const v: number = (dx * qx + dy * qy + dz * qz) * inv;
            if (v < 0 || u + v > 1) continue;
            const distance: number = (e2x * qx + e2y * qy + e2z * qz) * inv;
            if (distance > 1e-9 && distance < best) best = distance;
          }
          continue;
        }
        const left: number = nodeLeft[id]!;
        const right: number = nodeRight[id]!;
        const tl: number = rayBoxNear(
          left,
          ox,
          oy,
          oz,
          dx,
          dy,
          dz,
          invX,
          invY,
          invZ,
          best,
        );
        const tr: number = rayBoxNear(
          right,
          ox,
          oy,
          oz,
          dx,
          dy,
          dz,
          invX,
          invY,
          invZ,
          best,
        );
        ensureStack(top + 2);
        // Push farther child first so nearer child is popped first to tighten `best`.
        if (tl < Infinity && tr < Infinity) {
          if (tl <= tr) {
            stackNode[top] = right;
            stackNear[top] = tr;
            ++top;
            stackNode[top] = left;
            stackNear[top] = tl;
            ++top;
          } else {
            stackNode[top] = left;
            stackNear[top] = tl;
            ++top;
            stackNode[top] = right;
            stackNear[top] = tr;
            ++top;
          }
        } else if (tl < Infinity) {
          stackNode[top] = left;
          stackNear[top] = tl;
          ++top;
        } else if (tr < Infinity) {
          stackNode[top] = right;
          stackNear[top] = tr;
          ++top;
        }
      }
      return best;
    },
  };
}
