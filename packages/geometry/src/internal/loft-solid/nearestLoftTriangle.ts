import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";

interface INearestScratch {
  readonly stack: Int32Array;
  readonly least: Float64Array;
  readonly shared: Float64Array;
}

// Depth-indexed scratch frames isolate reentrant callers cleanly.
const nearestFrames: INearestScratch[] = [];
let nearestDepth: number = 0;

function acquireNearestFrame(depth: number): INearestScratch {
  let frame: INearestScratch | undefined = nearestFrames[depth];
  if (frame === undefined) {
    frame = {
      stack: new Int32Array(128),
      least: new Float64Array(128),
      shared: new Float64Array(3),
    };
    nearestFrames[depth] = frame;
  }
  return frame;
}

/**
 * Find the nearest triangle index of a lofted solid within `limit` (expanded by
 * `solid.rise`), writing `[bestDistSq, s1, s2]` to `out`.
 *
 * Returns:
 * - `>= 0`: index of the nearest triangle (breaking exact ties by lowest index).
 * - `-1`: no triangle lies within `limit`, and the point was not outside the root AABB.
 * - `-2`: early root AABB rejection (`limit < Infinity && reach > 0 && boxDistSq(bounds, 0, ...) >= limit2`),
 *   meaning the point is strictly outside the root AABB (winding === 0) with no hit.
 */
export function nearestLoftTriangle(
  part: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "leaves" | "reach" | "hint">,
  x: number,
  y: number,
  z: number,
  limit: number,
  out: Float64Array,
): number {
  const { solid, root, middle, leaves, reach: prunedReach, hint } = part;
  if (root === null) return -1;
  // The curved surface stands off its triangles by the rise at most.
  const reach: number = (limit > 0 ? limit : 0) + solid.rise;
  const limit2: number = reach * reach;
  const bounds: Float64Array = solid.bounds;
  // Early root AABB reject: strictly outside root AABB implies winding === 0 and no nearby triangle.
  if (limit < Infinity && reach > 0 && boxDistSq(bounds, 0, x, y, z) >= limit2)
    return -2;
  const { nodes, triangleCoeffs } = solid;
  const slabs: Float64Array | undefined = solid.nodeSlabs;
  const { stack, least, shared } = acquireNearestFrame(nearestDepth++);
  try {
    let best: number = limit2;
    let nearest: number = -1;
    let s1: number = 0;
    let s2: number = 0;

    // Seed the upper bound from the parent cell's nearest triangle (exact, bit-identical tie order),
    // and record it so the leaf scan never re-evaluates it a second time.
    const evaluatedHint: number = hint !== undefined && hint >= 0 ? hint : -1;
    if (evaluatedHint >= 0) {
      const d: number =
        triangleCoeffs !== undefined
          ? measurePrecomputed(triangleCoeffs, evaluatedHint, x, y, z, limit2, shared)
          : measure(solid, evaluatedHint, x, y, z, shared);
      if (d < limit2) {
        best = d;
        nearest = evaluatedHint;
        s1 = shared[1]!;
        s2 = shared[2]!;
      }
    }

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
        let leafDist: number = boxDistSq(bounds, leaf, x, y, z);
        if (leafDist >= limit2 || leafDist > best) continue;
        if (slabs !== undefined) {
          const s: number = 5 * leaf;
          if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0) {
            leafDist = refineSlabBound(slabs, s, x, y, z, leafDist);
            if (leafDist >= limit2 || leafDist > best) continue;
          }
        }
        const first: number = nodes[2 * leaf]!;
        const end: number = first - nodes[2 * leaf + 1]!;
        if (triangleCoeffs !== undefined) {
          for (let k: number = first; k < end; ++k) {
            if (k === evaluatedHint) continue;
            const d: number = measurePrecomputed(triangleCoeffs, k, x, y, z, best, shared);
            if (d >= limit2 || d > best || (d === best && nearest >= 0 && k >= nearest))
              continue;
            best = d;
            nearest = k;
            s1 = shared[1]!;
            s2 = shared[2]!;
          }
        } else {
          for (let k: number = first; k < end; ++k) {
            if (k === evaluatedHint) continue;
            const d: number = measure(solid, k, x, y, z, shared);
            if (d >= limit2 || d > best || (d === best && nearest >= 0 && k >= nearest))
              continue;
            best = d;
            nearest = k;
            s1 = shared[1]!;
            s2 = shared[2]!;
          }
        }
      }
    } else {
      let nodeDist: number = boxDistSq(bounds, root, x, y, z);
      if (nodeDist < limit2 && nodeDist <= best && slabs !== undefined) {
        const s: number = 5 * root;
        if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0)
          nodeDist = refineSlabBound(slabs, s, x, y, z, nodeDist);
      }
      if (nodeDist < limit2 && nodeDist <= best) {
        let node: number = root;
        let top: number = 0;
        for (;;) {
          const first: number = nodes[2 * node]!;
          const second: number = nodes[2 * node + 1]!;
          if (second > 0) {
            let one: number = boxDistSq(bounds, first, x, y, z);
            let hitOne: boolean = one < limit2 && one <= best;
            if (hitOne && slabs !== undefined) {
              const s: number = 5 * first;
              if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0) {
                one = refineSlabBound(slabs, s, x, y, z, one);
                hitOne = one < limit2 && one <= best;
              }
            }
            let two: number = boxDistSq(bounds, second, x, y, z);
            let hitTwo: boolean = two < limit2 && two <= best;
            if (hitTwo && slabs !== undefined) {
              const s: number = 5 * second;
              if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0) {
                two = refineSlabBound(slabs, s, x, y, z, two);
                hitTwo = two < limit2 && two <= best;
              }
            }
            if (hitOne && hitTwo) {
              // Descend directly into the closer child and defer only the farther one.
              if (one < two) {
                stack[top] = second;
                least[top++] = two;
                node = first;
                continue;
              }
              stack[top] = first;
              least[top++] = one;
              node = second;
              continue;
            }
            if (hitOne) {
              node = first;
              continue;
            }
            if (hitTwo) {
              node = second;
              continue;
            }
          } else {
            const end: number = first - second;
            if (triangleCoeffs !== undefined) {
              for (let k: number = first; k < end; ++k) {
                if (k === evaluatedHint) continue;
                const d: number = measurePrecomputed(triangleCoeffs, k, x, y, z, best, shared);
                if (d >= limit2 || d > best || (d === best && nearest >= 0 && k >= nearest))
                  continue;
                best = d;
                nearest = k;
                s1 = shared[1]!;
                s2 = shared[2]!;
              }
            } else {
              for (let k: number = first; k < end; ++k) {
                if (k === evaluatedHint) continue;
                const d: number = measure(solid, k, x, y, z, shared);
                if (d >= limit2 || d > best || (d === best && nearest >= 0 && k >= nearest))
                  continue;
                best = d;
                nearest = k;
                s1 = shared[1]!;
                s2 = shared[2]!;
              }
            }
          }
          let popped: boolean = false;
          while (top > 0) {
            nodeDist = least[--top]!;
            if (nodeDist < limit2 && nodeDist <= best) {
              node = stack[top]!;
              popped = true;
              break;
            }
          }
          if (!popped) break;
        }
      }
    }
    out[0] = best;
    out[1] = s1;
    out[2] = s2;
    return nearest;
  } finally {
    --nearestDepth;
  }
}

/** Squared distance from `(x, y, z)` to BVH node AABB `node`. */
function boxDistSq(
  bounds: Float64Array,
  node: number,
  x: number,
  y: number,
  z: number,
): number {
  const k: number = 6 * node;
  const lx: number = bounds[k]!;
  const hx: number = bounds[k + 3]!;
  const dx: number = x < lx ? lx - x : x > hx ? x - hx : 0;
  const ly: number = bounds[k + 1]!;
  const hy: number = bounds[k + 4]!;
  const dy: number = y < ly ? ly - y : y > hy ? y - hy : 0;
  const lz: number = bounds[k + 2]!;
  const hz: number = bounds[k + 5]!;
  const dz: number = z < lz ? lz - z : z > hz ? z - hz : 0;
  return dx * dx + dy * dy + dz * dz;
}

/**
 * Refine an AABB lower bound with a conservative oriented slab bound when
 * `node` has a coherent thin sloped slab (`slabs[s..s+2]` already non-zero).
 */
function refineSlabBound(
  slabs: Float64Array,
  s: number,
  x: number,
  y: number,
  z: number,
  aabbDist: number,
): number {
  const ux: number = slabs[s]!;
  const uy: number = slabs[s + 1]!;
  const uz: number = slabs[s + 2]!;
  const qx: number = ux * x;
  const qy: number = uy * y;
  const qz: number = uz * z;
  const qDot: number = qx + qy + qz;
  const lo: number = slabs[s + 3]!;
  const hi: number = slabs[s + 4]!;
  const rawGap: number = lo > qDot ? lo - qDot : qDot > hi ? qDot - hi : 0;
  if (!(rawGap > 0) || rawGap * rawGap <= aabbDist) return aabbDist;
  const qErr: number =
    8 * Number.EPSILON * (Math.abs(qx) + Math.abs(qy) + Math.abs(qz)) +
    Number.MIN_VALUE;
  const gap: number = rawGap - qErr;
  if (!(gap > 0) || !Number.isFinite(gap)) return aabbDist;
  const slabDist: number = gap * gap * (1 - 4 * Number.EPSILON);
  if (!Number.isFinite(slabDist)) return aabbDist;
  return slabDist > aabbDist ? slabDist : aabbDist;
}

/**
 * Bit-identical triangle closest-point projection reading precomputed coefficients.
 * Returns the squared distance directly and writes `(s, t)` into `shared[1..2]`
 * only when the distance can improve or tie `best`.
 */
function measurePrecomputed(
  coeffs: Float64Array,
  k: number,
  x: number,
  y: number,
  z: number,
  best: number,
  shared: Float64Array,
): number {
  const o: number = k << 4;
  const px: number = x - coeffs[o]!;
  const py: number = y - coeffs[o + 1]!;
  const pz: number = z - coeffs[o + 2]!;
  const ux: number = coeffs[o + 3]!;
  const uy: number = coeffs[o + 4]!;
  const uz: number = coeffs[o + 5]!;
  const vx: number = coeffs[o + 6]!;
  const vy: number = coeffs[o + 7]!;
  const vz: number = coeffs[o + 8]!;
  const uu: number = coeffs[o + 9]!;
  const uv: number = coeffs[o + 10]!;
  const vv: number = coeffs[o + 11]!;
  const pu: number = px * ux + py * uy + pz * uz;
  const pv: number = px * vx + py * vy + pz * vz;
  const area: number = coeffs[o + 12]!;
  const sn: number = vv * pu - uv * pv;
  const tn: number = uu * pv - uv * pu;
  let s: number;
  let t: number;
  if (area > 0 && sn >= 0 && tn >= 0 && sn + tn <= area) {
    s = sn / area;
    t = tn / area;
  } else {
    // The closest place lies on one of the three edges.
    let e1: number;
    let d1: number;
    if (pu <= 0 || !(uu > 0)) {
      e1 = 0;
      d1 = 0;
    } else if (pu >= uu) {
      e1 = 1;
      d1 = uu - 2 * pu;
    } else {
      e1 = pu / uu;
      if (e1 > 1) e1 = 1;
      d1 = e1 * e1 * uu - 2 * e1 * pu;
    }
    let e2: number;
    let d2: number;
    if (pv <= 0 || !(vv > 0)) {
      e2 = 0;
      d2 = 0;
    } else if (pv >= vv) {
      e2 = 1;
      d2 = vv - 2 * pv;
    } else {
      e2 = pv / vv;
      if (e2 > 1) e2 = 1;
      d2 = e2 * e2 * vv - 2 * e2 * pv;
    }
    const ww: number = coeffs[o + 13]!;
    const n3: number = coeffs[o + 14]! + pv - pu;
    let e3: number;
    let f3: number;
    let d3: number;
    if (n3 <= 0 || !(ww > 0)) {
      e3 = 0;
      f3 = 1;
      d3 = uu - 2 * pu;
    } else if (n3 >= ww) {
      e3 = 1;
      f3 = 0;
      d3 = vv - 2 * pv;
    } else {
      e3 = n3 / ww;
      if (e3 > 1) e3 = 1;
      f3 = 1 - e3;
      d3 = f3 * f3 * uu + 2 * f3 * e3 * uv + e3 * e3 * vv -
        2 * f3 * pu -
        2 * e3 * pv;
    }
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
  const d: number = qx * qx + qy * qy + qz * qz;
  if (d <= best) {
    shared[1] = s;
    shared[2] = t;
  }
  return d;
}

function measure(
  { positions, triangles }: ILoftSolid,
  k: number,
  x: number,
  y: number,
  z: number,
  shared: Float64Array,
): number {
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
  const d: number = qx * qx + qy * qy + qz * qz;
  shared[0] = d;
  shared[1] = s;
  shared[2] = t;
  return d;
}
