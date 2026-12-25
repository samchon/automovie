import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { boundLoftSolid } from "./boundLoftSolid";
import { windLoftSolid } from "./windLoftSolid";

// Nodes to visit and the square distances to their boxes.
const stack: Int32Array = new Int32Array(128);
const least: Float64Array = new Float64Array(128);
// Square distance to the triangle read last and its shares.
const shared: Float64Array = new Float64Array(3);

/**
 * Signed distance to a part's own solid, in its own coordinates. The vertex
 * normals of the closest triangle lift it to the curved loft.
 *
 * Null means that the point is outside by at least the limit. Without a limit
 * every point has a reading.
 */
export function readLoftSolid(
  part: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "leaves" | "reach">,
  x: number,
  y: number,
  z: number,
  limit: number = Infinity,
): ILoftSolidReading | null {
  return readLoftSolidWithWinding(part, x, y, z, limit, undefined);
}

function readLoftSolidWithWinding(
  part: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "leaves" | "reach">,
  x: number,
  y: number,
  z: number,
  limit: number,
  knownTurns: number | undefined,
): ILoftSolidReading | null {
  const { solid, root, middle, leaves, reach: prunedReach } = part;
  if (root === null)
    return { distance: -Infinity, normal: [0, 0, 0], vertices: [0, 0, 0], shares: [1, 0, 0] };
  // The curved surface stands off its triangles by the rise at most.
  const reach: number = Math.max(0, limit) + solid.rise;
  const limit2: number = reach * reach;
  let best: number = limit2;
  // Early root AABB reject: strictly outside root AABB implies winding === 0 and no nearby triangle.
  if (limit < Infinity && reach > 0 && boundLoftSolid(solid, 0, x, y, z) >= limit2)
    return null;
  const { positions, normals, triangles, nodes, triangleCoeffs } = solid;
  let nearest: number = -1;
  let s1: number = 0;
  let s2: number = 0;
  const canUseLeaves: boolean =
    limit < Infinity &&
    leaves !== undefined &&
    middle !== undefined &&
    prunedReach !== undefined &&
    prunedReach >= reach &&
    (x - middle.x) ** 2 + (y - middle.y) ** 2 + (z - middle.z) ** 2 <=
      (prunedReach - reach) ** 2;
  if (canUseLeaves) {
    for (let i: number = 0; i < leaves!.length; ++i) {
      const leaf: number = leaves![i]!;
      const leafDist: number = boundLoftSolid(solid, leaf, x, y, z);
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
    const rootDist: number = boundLoftSolid(solid, root, x, y, z);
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
          const one: number = boundLoftSolid(solid, first, x, y, z);
          const two: number = boundLoftSolid(solid, second, x, y, z);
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
  // No passage lies between the point and a middle closer than every triangle.
  // Inside/no-hit retries carry the already-evaluated winding at this exact (x, y, z).
  const turns: number =
    knownTurns !== undefined
      ? knownTurns
      : middle &&
          (middle.x - x) ** 2 + (middle.y - y) ** 2 + (middle.z - z) ** 2 <
            best * (1 - 1e-12)
        ? middle.turns
        : windLoftSolid(part, x, y, z);
  if (nearest < 0)
    return turns > 0
      ? readLoftSolidWithWinding({ solid, root: 0, middle }, x, y, z, Infinity, turns)
      : null;
  const v0: number = triangles[3 * nearest]!;
  const v1: number = triangles[3 * nearest + 1]!;
  const v2: number = triangles[3 * nearest + 2]!;
  const w0: number = 1 - s1 - s2;
  const p0: number = 3 * v0;
  const p1: number = 3 * v1;
  const p2: number = 3 * v2;
  const n0x: number = normals[p0]!;
  const n0y: number = normals[p0 + 1]!;
  const n0z: number = normals[p0 + 2]!;
  const n1x: number = normals[p1]!;
  const n1y: number = normals[p1 + 1]!;
  const n1z: number = normals[p1 + 2]!;
  const n2x: number = normals[p2]!;
  const n2y: number = normals[p2 + 1]!;
  const n2z: number = normals[p2 + 2]!;
  const x0: number = positions[p0]!;
  const y0: number = positions[p0 + 1]!;
  const z0: number = positions[p0 + 2]!;
  const x1: number = positions[p1]!;
  const y1: number = positions[p1 + 1]!;
  const z1: number = positions[p1 + 2]!;
  const x2: number = positions[p2]!;
  const y2: number = positions[p2 + 1]!;
  const z2: number = positions[p2 + 2]!;
  const nx: number = w0 * n0x + s1 * n1x + s2 * n2x;
  const ny: number = w0 * n0y + s1 * n1y + s2 * n2y;
  const nz: number = w0 * n0z + s1 * n1z + s2 * n2z;
  const fx: number = w0 * x0 + s1 * x1 + s2 * x2;
  const fy: number = w0 * y0 + s1 * y1 + s2 * y2;
  const fz: number = w0 * z0 + s1 * z1 + s2 * z2;
  let heights: number = 0;
  heights += w0 * n0x * x0;
  heights += w0 * n0y * y0;
  heights += w0 * n0z * z0;
  heights += s1 * n1x * x1;
  heights += s1 * n1y * y1;
  heights += s1 * n1z * z1;
  heights += s2 * n2x * x2;
  heights += s2 * n2y * y2;
  heights += s2 * n2z * z2;
  // Half the mean depth under the corners' tangent planes is how far the curved
  // surface rises over the flat triangle.
  const rise: number = (heights - nx * fx - ny * fy - nz * fz) / 2;
  const away: number = Math.sqrt(best);
  return {
    distance: (turns > 0 ? -away : away) - rise,
    normal: [nx, ny, nz],
    vertices: [v0, v1, v2],
    shares: [w0, s1, s2],
  };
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
