import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";

const PACKET_LEAF_CAP: number = 64;
const MAX_GATHER_STEPS: number = 256;

interface IPacketScratch {
  readonly gatherStack: Int32Array;
  readonly packetLeaves: Int32Array;
  readonly bvhStack: Int32Array;
  readonly bvhLeast: Float64Array;
  readonly shared: Float64Array;
}

// Depth-indexed scratch frames isolate reentrant callers (e.g. ArrayLike getters).
const packetFrames: IPacketScratch[] = [];
let packetDepth: number = 0;

function acquirePacketFrame(depth: number): IPacketScratch {
  let frame: IPacketScratch | undefined = packetFrames[depth];
  if (frame === undefined) {
    frame = {
      gatherStack: new Int32Array(128),
      packetLeaves: new Int32Array(PACKET_LEAF_CAP),
      bvhStack: new Int32Array(128),
      bvhLeast: new Float64Array(128),
      shared: new Float64Array(3),
    };
    packetFrames[depth] = frame;
  }
  return frame;
}

/**
 * Evaluate a packet of nearby nearest-triangle queries against one lofted part
 * by gathering a conservative candidate leaf list once using the packet's AABB
 * and the largest certified query upper bound over the packet, then refining
 * each query with exact incumbents, lowest-index ties, and no duplicate hint
 * evaluation.
 *
 * Writes per-query results into `outNearest`, `outBest`, `outS1`, `outS2`
 * bit-identically to calling `nearestLoftTriangle` for each query individually
 * (including `-2` root AABB misses with zero triangle evaluations and `-1`
 * within-box misses).
 */
export function nearestLoftTrianglePacket(
  part: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "leaves" | "reach" | "hint">,
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  zs: ArrayLike<number>,
  limits: ArrayLike<number>,
  count: number,
  outNearest: Int32Array,
  outBest: Float64Array,
  outS1: Float64Array,
  outS2: Float64Array,
  hints?: ArrayLike<number>,
): void {
  if (count <= 0) return;
  const { solid, root, middle, leaves, reach: prunedReach, hint: defaultHint } = part;
  if (root === null) {
    for (let q: number = 0; q < count; ++q) {
      outNearest[q] = -1;
      outBest[q] = 0;
      outS1[q] = 0;
      outS2[q] = 0;
    }
    return;
  }
  const { bounds, nodes, triangleCoeffs, rise } = solid;
  const slabs: Float64Array | undefined = solid.nodeSlabs;

  const frame: IPacketScratch = acquirePacketFrame(packetDepth++);
  try {
    const { gatherStack, packetLeaves, bvhStack, bvhLeast, shared } = frame;
    const activeIdx: Int32Array = new Int32Array(count);
    const activeX: Float64Array = new Float64Array(count);
    const activeY: Float64Array = new Float64Array(count);
    const activeZ: Float64Array = new Float64Array(count);
    const limit2s: Float64Array = new Float64Array(count);
    const evalHints: Int32Array = new Int32Array(count);
    let activeCount: number = 0;
    let qMinX: number = Infinity;
    let qMinY: number = Infinity;
    let qMinZ: number = Infinity;
    let qMaxX: number = -Infinity;
    let qMaxY: number = -Infinity;
    let qMaxZ: number = -Infinity;
    let maxBest: number = 0;
    let hasInfinite: boolean = false;
    let allUseLeaves: boolean =
      leaves !== undefined && middle !== undefined && prunedReach !== undefined;

    for (let q: number = 0; q < count; ++q) {
      const qx: number = xs[q]!;
      const qy: number = ys[q]!;
      const qz: number = zs[q]!;
      const lim: number = limits[q]!;
      const reach: number = (lim > 0 ? lim : 0) + rise;
      const lim2: number = reach * reach;
      if (lim < Infinity && reach > 0 && boxDistSq(bounds, 0, qx, qy, qz) >= lim2) {
        outNearest[q] = -2;
        outBest[q] = lim2;
        outS1[q] = 0;
        outS2[q] = 0;
        continue;
      }
      let best: number = lim2;
      let nearest: number = -1;
      let s1: number = 0;
      let s2: number = 0;
      const h: number =
        hints !== undefined ? hints[q]! : defaultHint !== undefined ? defaultHint : -1;
      const evaluatedHint: number = h >= 0 ? h : -1;
      if (evaluatedHint >= 0) {
        const d: number =
          triangleCoeffs !== undefined
            ? measurePrecomputed(triangleCoeffs, evaluatedHint, qx, qy, qz, lim2, shared)
            : measure(solid, evaluatedHint, qx, qy, qz, shared);
        if (d < lim2) {
          best = d;
          nearest = evaluatedHint;
          s1 = shared[1]!;
          s2 = shared[2]!;
        }
      }
      outNearest[q] = nearest;
      outBest[q] = best;
      outS1[q] = s1;
      outS2[q] = s2;
      limit2s[q] = lim2;
      evalHints[q] = evaluatedHint;
      activeX[activeCount] = qx;
      activeY[activeCount] = qy;
      activeZ[activeCount] = qz;
      activeIdx[activeCount++] = q;

      if (qx < qMinX) qMinX = qx;
      if (qx > qMaxX) qMaxX = qx;
      if (qy < qMinY) qMinY = qy;
      if (qy > qMaxY) qMaxY = qy;
      if (qz < qMinZ) qMinZ = qz;
      if (qz > qMaxZ) qMaxZ = qz;
      if (!Number.isFinite(best)) hasInfinite = true;
      else if (best > maxBest) maxBest = best;

      if (allUseLeaves) {
        if (lim < Infinity && prunedReach! >= reach) {
          const mx: number = qx - middle!.x;
          const my: number = qy - middle!.y;
          const mz: number = qz - middle!.z;
          const margin: number = prunedReach! - reach;
          if (mx * mx + my * my + mz * mz > margin * margin) allUseLeaves = false;
        } else {
          allUseLeaves = false;
        }
      }
    }

    if (activeCount === 0) return;

    let candidateLeaves: Int32Array | null = null;
    let candidateCount: number = 0;

    if (allUseLeaves) {
      candidateLeaves = leaves!;
      candidateCount = leaves!.length;
    } else if (activeCount >= 2 && !hasInfinite) {
      // Strictly conservative packet upper bound including binary64 rounding margin.
      const packetBoundSq: number =
        maxBest * (1 + 16 * Number.EPSILON) + Number.MIN_VALUE;
      let rootDist: number = boxToBoxDistSq(bounds, root, qMinX, qMinY, qMinZ, qMaxX, qMaxY, qMaxZ);
      if (rootDist <= packetBoundSq && slabs !== undefined) {
        const s: number = 5 * root;
        if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0)
          rootDist = refineSlabBoundBox(slabs, s, qMinX, qMinY, qMinZ, qMaxX, qMaxY, qMaxZ, rootDist);
      }
      if (rootDist > packetBoundSq) {
        candidateLeaves = packetLeaves;
        candidateCount = 0;
      } else {
        let stackTop: number = 1;
        gatherStack[0] = root;
        let overflow: boolean = false;
        let steps: number = 0;
        while (stackTop > 0) {
          if (++steps > MAX_GATHER_STEPS) {
            overflow = true;
            break;
          }
          const cur: number = gatherStack[--stackTop]!;
          let dist: number = boxToBoxDistSq(bounds, cur, qMinX, qMinY, qMinZ, qMaxX, qMaxY, qMaxZ);
          if (dist > packetBoundSq) continue;
          if (slabs !== undefined) {
            const s: number = 5 * cur;
            if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0) {
              dist = refineSlabBoundBox(slabs, s, qMinX, qMinY, qMinZ, qMaxX, qMaxY, qMaxZ, dist);
              if (dist > packetBoundSq) continue;
            }
          }
          const first: number = nodes[2 * cur]!;
          const second: number = nodes[2 * cur + 1]!;
          if (second < 0) {
            if (candidateCount === PACKET_LEAF_CAP) {
              overflow = true;
              break;
            }
            packetLeaves[candidateCount++] = cur;
          } else {
            // Visit `first` before `second` in canonical ascending order.
            gatherStack[stackTop++] = second;
            gatherStack[stackTop++] = first;
          }
        }
        if (!overflow) candidateLeaves = packetLeaves;
      }
    }

    if (candidateLeaves !== null) {
      for (let a: number = 0; a < activeCount; ++a) {
        const q: number = activeIdx[a]!;
        const qx: number = activeX[a]!;
        const qy: number = activeY[a]!;
        const qz: number = activeZ[a]!;
        const lim2: number = limit2s[q]!;
        const evaluatedHint: number = evalHints[q]!;
        let best: number = outBest[q]!;
        let nearest: number = outNearest[q]!;
        let s1: number = outS1[q]!;
        let s2: number = outS2[q]!;
        for (let i: number = 0; i < candidateCount; ++i) {
          const leaf: number = candidateLeaves[i]!;
          let leafDist: number = boxDistSq(bounds, leaf, qx, qy, qz);
          if (leafDist >= lim2 || leafDist > best) continue;
          if (slabs !== undefined) {
            const s: number = 5 * leaf;
            if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0) {
              leafDist = refineSlabBound(slabs, s, qx, qy, qz, leafDist);
              if (leafDist >= lim2 || leafDist > best) continue;
            }
          }
          const first: number = nodes[2 * leaf]!;
          const end: number = first - nodes[2 * leaf + 1]!;
          if (triangleCoeffs !== undefined) {
            for (let k: number = first; k < end; ++k) {
              if (k === evaluatedHint) continue;
              const d: number = measurePrecomputed(triangleCoeffs, k, qx, qy, qz, best, shared);
              if (d >= lim2 || d > best || (d === best && nearest >= 0 && k >= nearest)) continue;
              best = d;
              nearest = k;
              s1 = shared[1]!;
              s2 = shared[2]!;
            }
          } else {
            for (let k: number = first; k < end; ++k) {
              if (k === evaluatedHint) continue;
              const d: number = measure(solid, k, qx, qy, qz, shared);
              if (d >= lim2 || d > best || (d === best && nearest >= 0 && k >= nearest)) continue;
              best = d;
              nearest = k;
              s1 = shared[1]!;
              s2 = shared[2]!;
            }
          }
        }
        outNearest[q] = nearest;
        outBest[q] = best;
        outS1[q] = s1;
        outS2[q] = s2;
      }
      return;
    }

    // Per-query BVH fallback (preserves already-evaluated hints and incumbents).
    for (let a: number = 0; a < activeCount; ++a) {
      const q: number = activeIdx[a]!;
      const qx: number = activeX[a]!;
      const qy: number = activeY[a]!;
      const qz: number = activeZ[a]!;
      const lim2: number = limit2s[q]!;
      const evaluatedHint: number = evalHints[q]!;
      let best: number = outBest[q]!;
      let nearest: number = outNearest[q]!;
      let s1: number = outS1[q]!;
      let s2: number = outS2[q]!;
      let nodeDist: number = boxDistSq(bounds, root, qx, qy, qz);
      if (nodeDist < lim2 && nodeDist <= best && slabs !== undefined) {
        const s: number = 5 * root;
        if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0)
          nodeDist = refineSlabBound(slabs, s, qx, qy, qz, nodeDist);
      }
      if (nodeDist < lim2 && nodeDist <= best) {
        let node: number = root;
        let top: number = 0;
        for (;;) {
          const first: number = nodes[2 * node]!;
          const second: number = nodes[2 * node + 1]!;
          if (second > 0) {
            let one: number = boxDistSq(bounds, first, qx, qy, qz);
            let hitOne: boolean = one < lim2 && one <= best;
            if (hitOne && slabs !== undefined) {
              const s: number = 5 * first;
              if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0) {
                one = refineSlabBound(slabs, s, qx, qy, qz, one);
                hitOne = one < lim2 && one <= best;
              }
            }
            let two: number = boxDistSq(bounds, second, qx, qy, qz);
            let hitTwo: boolean = two < lim2 && two <= best;
            if (hitTwo && slabs !== undefined) {
              const s: number = 5 * second;
              if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0) {
                two = refineSlabBound(slabs, s, qx, qy, qz, two);
                hitTwo = two < lim2 && two <= best;
              }
            }
            if (hitOne && hitTwo) {
              if (one < two) {
                bvhStack[top] = second;
                bvhLeast[top++] = two;
                node = first;
                continue;
              }
              bvhStack[top] = first;
              bvhLeast[top++] = one;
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
                const d: number = measurePrecomputed(triangleCoeffs, k, qx, qy, qz, best, shared);
                if (d >= lim2 || d > best || (d === best && nearest >= 0 && k >= nearest)) continue;
                best = d;
                nearest = k;
                s1 = shared[1]!;
                s2 = shared[2]!;
              }
            } else {
              for (let k: number = first; k < end; ++k) {
                if (k === evaluatedHint) continue;
                const d: number = measure(solid, k, qx, qy, qz, shared);
                if (d >= lim2 || d > best || (d === best && nearest >= 0 && k >= nearest)) continue;
                best = d;
                nearest = k;
                s1 = shared[1]!;
                s2 = shared[2]!;
              }
            }
          }
          let popped: boolean = false;
          while (top > 0) {
            nodeDist = bvhLeast[--top]!;
            if (nodeDist < lim2 && nodeDist <= best) {
              node = bvhStack[top]!;
              popped = true;
              break;
            }
          }
          if (!popped) break;
        }
      }
      outNearest[q] = nearest;
      outBest[q] = best;
      outS1[q] = s1;
      outS2[q] = s2;
    }
  } finally {
    --packetDepth;
  }
}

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

/** Monotonic conservative squared distance between BVH node AABB and query packet AABB. */
function boxToBoxDistSq(
  bounds: Float64Array,
  node: number,
  qMinX: number,
  qMinY: number,
  qMinZ: number,
  qMaxX: number,
  qMaxY: number,
  qMaxZ: number,
): number {
  const k: number = 6 * node;
  const lx: number = bounds[k]!;
  const hx: number = bounds[k + 3]!;
  const dx: number = qMaxX < lx ? lx - qMaxX : qMinX > hx ? qMinX - hx : 0;
  const ly: number = bounds[k + 1]!;
  const hy: number = bounds[k + 4]!;
  const dy: number = qMaxY < ly ? ly - qMaxY : qMinY > hy ? qMinY - hy : 0;
  const lz: number = bounds[k + 2]!;
  const hz: number = bounds[k + 5]!;
  const dz: number = qMaxZ < lz ? lz - qMaxZ : qMinZ > hz ? qMinZ - hz : 0;
  return dx * dx + dy * dy + dz * dz;
}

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

function refineSlabBoundBox(
  slabs: Float64Array,
  s: number,
  qMinX: number,
  qMinY: number,
  qMinZ: number,
  qMaxX: number,
  qMaxY: number,
  qMaxZ: number,
  aabbDist: number,
): number {
  const ux: number = slabs[s]!;
  const uy: number = slabs[s + 1]!;
  const uz: number = slabs[s + 2]!;
  const lo: number = slabs[s + 3]!;
  const hi: number = slabs[s + 4]!;
  const minX: number = ux >= 0 ? ux * qMinX : ux * qMaxX;
  const maxX: number = ux >= 0 ? ux * qMaxX : ux * qMinX;
  const minY: number = uy >= 0 ? uy * qMinY : uy * qMaxY;
  const maxY: number = uy >= 0 ? uy * qMaxY : uy * qMinY;
  const minZ: number = uz >= 0 ? uz * qMinZ : uz * qMaxZ;
  const maxZ: number = uz >= 0 ? uz * qMaxZ : uz * qMinZ;
  const minDot: number = minX + minY + minZ;
  const maxDot: number = maxX + maxY + maxZ;
  let rawGap: number;
  let qErr: number;
  if (lo > maxDot) {
    rawGap = lo - maxDot;
    qErr = 8 * Number.EPSILON * (Math.abs(maxX) + Math.abs(maxY) + Math.abs(maxZ)) + Number.MIN_VALUE;
  } else if (minDot > hi) {
    rawGap = minDot - hi;
    qErr = 8 * Number.EPSILON * (Math.abs(minX) + Math.abs(minY) + Math.abs(minZ)) + Number.MIN_VALUE;
  } else {
    return aabbDist;
  }
  if (!(rawGap > 0) || rawGap * rawGap <= aabbDist) return aabbDist;
  const gap: number = rawGap - qErr;
  if (!(gap > 0) || !Number.isFinite(gap)) return aabbDist;
  const slabDist: number = gap * gap * (1 - 4 * Number.EPSILON);
  if (!Number.isFinite(slabDist)) return aabbDist;
  return slabDist > aabbDist ? slabDist : aabbDist;
}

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
