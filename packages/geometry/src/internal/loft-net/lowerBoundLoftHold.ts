import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";

const nodeMinCache: WeakMap<Float64Array, Float64Array | null> = new WeakMap();

/**
 * Certified lower bound on `part.holds` over every point `q` on `part.solid`'s
 * triangle surface within `queryRadius` of local point `(lx, ly, lz)`.
 *
 * Returns `1` immediately when `holds` is absent or identically `>= 1`.
 * Otherwise caches a bottom-up BVH per-node minimum once per `holds` array and
 * traverses only subtrees whose AABB lies within `queryRadius` and whose
 * minimum hold lies below the current best (stopping early below `stopBelow`).
 */
export function lowerBoundLoftHold(
  part: Pick<ILoftComposition.IPart, "solid" | "root">,
  holds: Float64Array | undefined,
  lx: number,
  ly: number,
  lz: number,
  queryRadius: number,
  stopBelow: number = 0,
): number {
  if (holds === undefined || part.root === null) return 1;
  const nodeMin: Float64Array | null = getNodeMinHolds(part.solid, holds);
  if (nodeMin === null) return 1;
  if (queryRadius === Infinity) return nodeMin[part.root]!;
  if (queryRadius >= 0) {
    // valid finite non-negative query radius
  } else return 0;

  const { nodes, bounds, triangles, positions } = part.solid;
  const r2: number = queryRadius * queryRadius;
  let best: number = 1;
  const stack: number[] = [part.root];

  while (stack.length > 0) {
    const node: number = stack.pop()!;
    if (nodeMin[node]! >= best) continue;
    if (boxDistSq(bounds, node, lx, ly, lz) > r2) continue;
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second >= 0) {
      stack.push(first, second);
      continue;
    }
    const end: number = first - second;
    for (let t: number = first; t < end; ++t) {
      const t3: number = 3 * t;
      const v0: number = triangles[t3]!;
      const v1: number = triangles[t3 + 1]!;
      const v2: number = triangles[t3 + 2]!;
      const h0: number = clampHold(holds[v0]!);
      const h1: number = clampHold(holds[v1]!);
      const h2: number = clampHold(holds[v2]!);
      const triMin: number = h0 <= h1 ? (h0 <= h2 ? h0 : h2) : (h1 <= h2 ? h1 : h2);
      if (triMin >= best) continue;
      if (triangleDistSq(positions, v0, v1, v2, lx, ly, lz) <= r2) {
        best = triMin;
        if (best < stopBelow) return best;
      }
    }
  }
  return best;
}

function clampHold(value: number): number {
  return value >= 0 ? (value >= 1 ? 1 : value) : 0;
}

function getNodeMinHolds(
  solid: ILoftSolid,
  holds: Float64Array,
): Float64Array | null {
  const cached: Float64Array | null | undefined = nodeMinCache.get(holds);
  if (cached !== undefined) return cached;

  let allUnit: boolean = true;
  for (let i: number = 0; i < holds.length; ++i) {
    if (holds[i]! >= 1) continue;
    allUnit = false;
    break;
  }
  if (allUnit) {
    nodeMinCache.set(holds, null);
    return null;
  }

  const { nodes, triangles } = solid;
  const nodeCount: number = nodes.length / 2;
  const nodeMin: Float64Array = new Float64Array(nodeCount);
  const fill = (node: number): number => {
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second >= 0) {
      const a: number = fill(first);
      const b: number = fill(second);
      const m: number = a <= b ? a : b;
      nodeMin[node] = m;
      return m;
    }
    let m: number = 1;
    const end: number = first - second;
    for (let t: number = first; t < end; ++t) {
      const t3: number = 3 * t;
      const h0: number = clampHold(holds[triangles[t3]!]!);
      const h1: number = clampHold(holds[triangles[t3 + 1]!]!);
      const h2: number = clampHold(holds[triangles[t3 + 2]!]!);
      if (h0 < m) m = h0;
      if (h1 < m) m = h1;
      if (h2 < m) m = h2;
    }
    nodeMin[node] = m;
    return m;
  };
  if (nodeCount > 0) fill(0);
  nodeMinCache.set(holds, nodeMin);
  return nodeMin;
}

function boxDistSq(
  bounds: Float64Array,
  node: number,
  x: number,
  y: number,
  z: number,
): number {
  const k: number = 6 * node;
  const minX: number = bounds[k]!;
  const minY: number = bounds[k + 1]!;
  const minZ: number = bounds[k + 2]!;
  const maxX: number = bounds[k + 3]!;
  const maxY: number = bounds[k + 4]!;
  const maxZ: number = bounds[k + 5]!;
  const dx: number = x < minX ? minX - x : x > maxX ? x - maxX : 0;
  const dy: number = y < minY ? minY - y : y > maxY ? y - maxY : 0;
  const dz: number = z < minZ ? minZ - z : z > maxZ ? z - maxZ : 0;
  return dx * dx + dy * dy + dz * dz;
}

/** Exact squared Euclidean distance from `(px, py, pz)` to triangle `(v0, v1, v2)`. */
function triangleDistSq(
  positions: Float64Array,
  v0: number,
  v1: number,
  v2: number,
  px: number,
  py: number,
  pz: number,
): number {
  const o0: number = 3 * v0;
  const o1: number = 3 * v1;
  const o2: number = 3 * v2;
  const ax: number = positions[o0]!;
  const ay: number = positions[o0 + 1]!;
  const az: number = positions[o0 + 2]!;
  const bx: number = positions[o1]!;
  const by: number = positions[o1 + 1]!;
  const bz: number = positions[o1 + 2]!;
  const cx: number = positions[o2]!;
  const cy: number = positions[o2 + 1]!;
  const cz: number = positions[o2 + 2]!;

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
    const v: number = d1 / (d1 - d3);
    const dx: number = px - (ax + v * abx);
    const dy: number = py - (ay + v * aby);
    const dz: number = pz - (az + v * abz);
    return dx * dx + dy * dy + dz * dz;
  }

  const cpx: number = px - cx;
  const cpy: number = py - cy;
  const cpz: number = pz - cz;
  const d5: number = abx * cpx + aby * cpy + abz * cpz;
  const d6: number = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return cpx * cpx + cpy * cpy + cpz * cpz;

  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w: number = d2 / (d2 - d6);
    const dx: number = px - (ax + w * acx);
    const dy: number = py - (ay + w * acy);
    const dz: number = pz - (az + w * acz);
    return dx * dx + dy * dy + dz * dz;
  }

  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w: number = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const dx: number = px - (bx + w * (cx - bx));
    const dy: number = py - (by + w * (cy - by));
    const dz: number = pz - (bz + w * (cz - bz));
    return dx * dx + dy * dy + dz * dz;
  }

  const denom: number = 1 / (va + vb + vc);
  const v: number = vb * denom;
  const w: number = vc * denom;
  const dx: number = px - (ax + abx * v + acx * w);
  const dy: number = py - (ay + aby * v + acy * w);
  const dz: number = pz - (az + abz * v + acz * w);
  return dx * dx + dy * dy + dz * dz;
}
