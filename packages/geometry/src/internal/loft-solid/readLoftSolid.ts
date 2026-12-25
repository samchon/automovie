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
  part: Pick<ILoftComposition.IPart, "solid" | "root" | "middle">, x: number, y: number, z: number,
  limit: number = Infinity,
): ILoftSolidReading | null {
  const { solid, root, middle } = part;
  if (root === null)
    return { distance: -Infinity, normal: [0, 0, 0], vertices: [0, 0, 0], shares: [1, 0, 0] };
  const { positions, normals, triangles, nodes } = solid;
  // The curved surface stands off its triangles by the rise at most.
  const reach: number = Math.max(0, limit) + solid.rise;
  let nearest: number = -1;
  let best: number = reach * reach;
  let s1: number = 0;
  let s2: number = 0;
  let top: number = 1;
  stack[0] = root;
  least[0] = 0;
  while (top > 0) {
    if (least[--top]! >= best) continue;
    const node: number = stack[top]!;
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second > 0) {
      const one: number = boundLoftSolid(solid, first, x, y, z);
      const two: number = boundLoftSolid(solid, second, x, y, z);
      // The closer child comes next. Its answer often rules out the other.
      const near: boolean = one < two;
      stack[top] = near ? second : first;
      least[top++] = near ? two : one;
      stack[top] = near ? first : second;
      least[top++] = near ? one : two;
      continue;
    }
    for (let k = first; k < first - second; ++k) {
      measure(solid, k, x, y, z);
      if (shared[0]! >= best) continue;
      best = shared[0]!;
      nearest = k;
      s1 = shared[1]!;
      s2 = shared[2]!;
    }
  }
  // No passage lies between the point and a middle closer than every triangle.
  const turns: number = middle && (middle.x - x) ** 2 + (middle.y - y) ** 2 + (middle.z - z) ** 2 < best * (1 - 1e-12)
    ? middle.turns
    : windLoftSolid(part, x, y, z);
  if (nearest < 0) return turns > 0 ? readLoftSolid(part, x, y, z) : null;
  const vertices: [number, number, number] =
    [
      triangles[3 * nearest]!,
      triangles[3 * nearest + 1]!,
      triangles[3 * nearest + 2]!,
    ];
  const shares: [number, number, number] = [1 - s1 - s2, s1, s2];
  const normal: [number, number, number] = [0, 0, 0];
  const foot: [number, number, number] = [0, 0, 0];
  let heights: number = 0;
  for (let i = 0; i < 3; ++i) {
    const v: number = 3 * vertices[i]!;
    const w: number = shares[i]!;
    for (let a = 0; a < 3; ++a) {
      normal[a]! += w * normals[v + a]!;
      foot[a]! += w * positions[v + a]!;
      heights += w * normals[v + a]! * positions[v + a]!;
    }
  }
  // Half the mean depth under the corners' tangent planes is how far the curved
  // surface rises over the flat triangle.
  const rise: number = (heights -
    normal[0] * foot[0] -
    normal[1] * foot[1] -
    normal[2] * foot[2]) /
    2;
  const away: number = Math.sqrt(best);
  return {
    distance: (turns > 0 ? -away : away) - rise,
    normal,
    vertices,
    shares,
  };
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
