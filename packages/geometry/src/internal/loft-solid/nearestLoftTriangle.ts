import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import { boundLoftSolid } from "./boundLoftSolid";

// Nodes to visit and the conservative lower-bound square distances to them.
const stack: Int32Array = new Int32Array(128);
const least: Float64Array = new Float64Array(128);
// Square distance to the triangle read last and its barycentric shares (s1, s2).
const shared: Float64Array = new Float64Array(3);

/**
 * Find the nearest triangle index of a lofted solid within `limit` (expanded by
 * `solid.rise`), writing `[bestDistSq, s1, s2]` to `out`.
 *
 * Returns:
 * - `>= 0`: index of the nearest triangle (breaking exact ties by lowest index).
 * - `-1`: no triangle lies within `limit`, and the point was not outside the root AABB.
 * - `-2`: early root AABB rejection (`limit < Infinity && reach > 0 && boundLoftSolid(solid, 0, ...) >= limit2`),
 *   meaning the point is strictly outside the root AABB (winding === 0) with no hit.
 */
export function nearestLoftTriangle(
  part: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "leaves" | "reach">,
  x: number,
  y: number,
  z: number,
  limit: number,
  out: Float64Array,
): number {
  const { solid, root, middle, leaves, reach: prunedReach } = part;
  if (root === null) return -1;
  // The curved surface stands off its triangles by the rise at most.
  const reach: number = Math.max(0, limit) + solid.rise;
  const limit2: number = reach * reach;
  // Early root AABB reject: strictly outside root AABB implies winding === 0 and no nearby triangle.
  if (limit < Infinity && reach > 0 && boundLoftSolid(solid, 0, x, y, z) >= limit2)
    return -2;
  const { nodes, triangleCoeffs } = solid;
  let best: number = limit2;
  let nearest: number = -1;
  let s1: number = 0;
  let s2: number = 0;
  let canUseLeaves: boolean = false;
  if (
    limit < Infinity &&
    leaves !== undefined &&
    middle !== undefined &&
    prunedReach !== undefined &&
    prunedReach >= reach
  ) {
    const mx: number = x - middle.x;
    const my: number = y - middle.y;
    const mz: number = z - middle.z;
    const margin: number = prunedReach - reach;
    canUseLeaves = mx * mx + my * my + mz * mz <= margin * margin;
  }
  if (canUseLeaves) {
    for (let i: number = 0; i < leaves!.length; ++i) {
      const leaf: number = leaves![i]!;
      const leafDist: number = boundLoftNode(solid, leaf, x, y, z, limit2, best);
      if (leafDist >= limit2 || leafDist > best) continue;
      const first: number = nodes[2 * leaf]!;
      const end: number = first - nodes[2 * leaf + 1]!;
      for (let k: number = first; k < end; ++k) {
        if (triangleCoeffs !== undefined) measurePrecomputed(triangleCoeffs, k, x, y, z);
        else measure(solid, k, x, y, z);
        const d: number = shared[0]!;
        if (d >= limit2 || d > best || (d === best && nearest >= 0 && k >= nearest))
          continue;
        best = d;
        nearest = k;
        s1 = shared[1]!;
        s2 = shared[2]!;
      }
    }
  } else {
    const rootDist: number = boundLoftNode(solid, root, x, y, z, limit2, best);
    if (rootDist < limit2) {
      let top: number = 1;
      stack[0] = root;
      least[0] = rootDist;
      while (top > 0) {
        const nodeDist: number = least[--top]!;
        if (nodeDist >= limit2 || nodeDist > best) continue;
        const node: number = stack[top]!;
        const first: number = nodes[2 * node]!;
        const second: number = nodes[2 * node + 1]!;
        if (second > 0) {
          const one: number = boundLoftNode(solid, first, x, y, z, limit2, best);
          const two: number = boundLoftNode(solid, second, x, y, z, limit2, best);
          // The closer child comes next. Its answer often rules out the other.
          if (one < two) {
            if (two < limit2 && two <= best) {
              stack[top] = second;
              least[top++] = two;
            }
            if (one < limit2 && one <= best) {
              stack[top] = first;
              least[top++] = one;
            }
          } else {
            if (one < limit2 && one <= best) {
              stack[top] = first;
              least[top++] = one;
            }
            if (two < limit2 && two <= best) {
              stack[top] = second;
              least[top++] = two;
            }
          }
          continue;
        }
        const end: number = first - second;
        for (let k: number = first; k < end; ++k) {
          if (triangleCoeffs !== undefined) measurePrecomputed(triangleCoeffs, k, x, y, z);
          else measure(solid, k, x, y, z);
          const d: number = shared[0]!;
          if (d >= limit2 || d > best || (d === best && nearest >= 0 && k >= nearest))
            continue;
          best = d;
          nearest = k;
          s1 = shared[1]!;
          s2 = shared[2]!;
        }
      }
    }
  }
  out[0] = best;
  out[1] = s1;
  out[2] = s2;
  return nearest;
}

/**
 * Certified lower bound on the squared distance from `(x, y, z)` to every
 * triangle under `node`, combining AABB and conservative oriented slab bounds.
 */
function boundLoftNode(
  solid: ILoftSolid,
  node: number,
  x: number,
  y: number,
  z: number,
  limit2: number,
  best: number,
): number {
  const aabbDist: number = boundLoftSolid(solid, node, x, y, z);
  if (aabbDist >= limit2 || aabbDist > best) return aabbDist;
  const slabs: Float64Array | undefined = solid.nodeSlabs;
  if (slabs === undefined) return aabbDist;
  const s: number = 5 * node;
  const ux: number = slabs[s]!;
  const uy: number = slabs[s + 1]!;
  const uz: number = slabs[s + 2]!;
  if (ux === 0 && uy === 0 && uz === 0) return aabbDist;
  const qx: number = ux * x;
  const qy: number = uy * y;
  const qz: number = uz * z;
  const qDot: number = qx + qy + qz;
  const qErr: number =
    8 * Number.EPSILON * (Math.abs(qx) + Math.abs(qy) + Math.abs(qz)) +
    Number.MIN_VALUE;
  const lo: number = slabs[s + 3]!;
  const hi: number = slabs[s + 4]!;
  const rawGap: number = lo > qDot ? lo - qDot : qDot > hi ? qDot - hi : 0;
  const gap: number = rawGap - qErr;
  if (!(gap > 0) || !Number.isFinite(gap)) return aabbDist;
  const slabDist: number = gap * gap * (1 - 4 * Number.EPSILON);
  if (!Number.isFinite(slabDist)) return aabbDist;
  return slabDist > aabbDist ? slabDist : aabbDist;
}

/** Bit-identical triangle closest-point projection reading precomputed coefficients. */
function measurePrecomputed(
  coeffs: Float64Array,
  k: number,
  x: number,
  y: number,
  z: number,
): void {
  const o: number = k << 4;
  const ux: number = coeffs[o + 3]!;
  const uy: number = coeffs[o + 4]!;
  const uz: number = coeffs[o + 5]!;
  const vx: number = coeffs[o + 6]!;
  const vy: number = coeffs[o + 7]!;
  const vz: number = coeffs[o + 8]!;
  const px: number = x - coeffs[o]!;
  const py: number = y - coeffs[o + 1]!;
  const pz: number = z - coeffs[o + 2]!;
  const uu: number = coeffs[o + 9]!;
  const uv: number = coeffs[o + 10]!;
  const vv: number = coeffs[o + 11]!;
  const pu: number = px * ux + py * uy + pz * uz;
  const pv: number = px * vx + py * vy + pz * vz;
  const area: number = coeffs[o + 12]!;
  let s: number = area > 0 ? (vv * pu - uv * pv) / area : -1;
  let t: number = area > 0 ? (uu * pv - uv * pu) / area : -1;
  if (s < 0 || t < 0 || s + t > 1) {
    // The closest place lies on one of the three edges.
    const e1: number = uu > 0 ? Math.min(1, Math.max(0, pu / uu)) : 0;
    const e2: number = vv > 0 ? Math.min(1, Math.max(0, pv / vv)) : 0;
    const ww: number = coeffs[o + 13]!;
    const e3: number = ww > 0
      ? Math.min(1, Math.max(0, (coeffs[o + 14]! + pv - pu) / ww))
      : 0;
    const d1: number = e1 * e1 * uu - 2 * e1 * pu;
    const d2: number = e2 * e2 * vv - 2 * e2 * pv;
    const f3: number = 1 - e3;
    const d3: number = f3 * f3 * uu + 2 * f3 * e3 * uv + e3 * e3 * vv -
      2 * f3 * pu -
      2 * e3 * pv;
    if (d1 <= d2 && d1 <= d3) {
      s = e1;
      t = 0;
    } else if (d2 <= d3) {
      s = 0;
      t = e2;
    } else {
      s = f3;
      t = e3;
    }
  }
  const qx: number = px - s * ux - t * vx;
  const qy: number = py - s * uy - t * vy;
  const qz: number = pz - s * uz - t * vz;
  shared[0] = qx * qx + qy * qy + qz * qz;
  shared[1] = s;
  shared[2] = t;
}

function measure(
  { positions, triangles }: ILoftSolid, k: number, x: number, y: number, z: number,
): void {
  const a: number = 3 * triangles[3 * k]!;
  const b: number = 3 * triangles[3 * k + 1]!;
  const c: number = 3 * triangles[3 * k + 2]!;
  const ax: number = positions[a]!;
  const ay: number = positions[a + 1]!;
  const az: number = positions[a + 2]!;
  const ux: number = positions[b]! - ax;
  const uy: number = positions[b + 1]! - ay;
  const uz: number = positions[b + 2]! - az;
  const vx: number = positions[c]! - ax;
  const vy: number = positions[c + 1]! - ay;
  const vz: number = positions[c + 2]! - az;
  const px: number = x - ax;
  const py: number = y - ay;
  const pz: number = z - az;
  const uu: number = ux * ux + uy * uy + uz * uz;
  const uv: number = ux * vx + uy * vy + uz * vz;
  const vv: number = vx * vx + vy * vy + vz * vz;
  const pu: number = px * ux + py * uy + pz * uz;
  const pv: number = px * vx + py * vy + pz * vz;
  const area: number = uu * vv - uv * uv;
  let s: number = area > 0 ? (vv * pu - uv * pv) / area : -1;
  let t: number = area > 0 ? (uu * pv - uv * pu) / area : -1;
  if (s < 0 || t < 0 || s + t > 1) {
    // The closest place lies on one of the three edges.
    const e1: number = uu > 0 ? Math.min(1, Math.max(0, pu / uu)) : 0;
    const e2: number = vv > 0 ? Math.min(1, Math.max(0, pv / vv)) : 0;
    const ww: number = uu - 2 * uv + vv;
    const e3: number = ww > 0
      ? Math.min(1, Math.max(0, (uu - uv + pv - pu) / ww))
      : 0;
    const d1: number = e1 * e1 * uu - 2 * e1 * pu;
    const d2: number = e2 * e2 * vv - 2 * e2 * pv;
    const f3: number = 1 - e3;
    const d3: number = f3 * f3 * uu + 2 * f3 * e3 * uv + e3 * e3 * vv -
      2 * f3 * pu -
      2 * e3 * pv;
    if (d1 <= d2 && d1 <= d3) {
      s = e1;
      t = 0;
    } else if (d2 <= d3) {
      s = 0;
      t = e2;
    } else {
      s = f3;
      t = e3;
    }
  }
  const qx: number = px - s * ux - t * vx;
  const qy: number = py - s * uy - t * vy;
  const qz: number = pz - s * uz - t * vz;
  shared[0] = qx * qx + qy * qy + qz * qz;
  shared[1] = s;
  shared[2] = t;
}
