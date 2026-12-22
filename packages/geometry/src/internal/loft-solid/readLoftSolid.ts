import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { boundLoftSolid } from "./boundLoftSolid";
import { isInsideLoftSolid } from "./isInsideLoftSolid";

const stack: Int32Array = new Int32Array(128);
// Square distance to the triangle read last and its shares.
const shared: Float64Array = new Float64Array(3);

/**
 * Signed distance to a loft. The vertex normals of the closest triangle lift it
 * to the curved loft.
 */
export function readLoftSolid(solid: ILoftSolid, x: number, y: number, z: number): ILoftSolidReading {
  const { positions, normals, triangles, nodes, recent } = solid;
  // Queries come in order through space, so the last answer is a good start.
  let nearest: number = recent[0]!;
  measure(solid, nearest, x, y, z);
  let best: number = shared[0]!;
  let s1: number = shared[1]!;
  let s2: number = shared[2]!;
  let top: number = 0;
  stack[top++] = 0;
  while (top > 0) {
    const node: number = stack[--top]!;
    if (boundLoftSolid(solid, node, x, y, z) >= best) continue;
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second > 0) {
      const near: boolean = boundLoftSolid(solid, first, x, y, z) < boundLoftSolid(solid, second, x, y, z);
      stack[top++] = near ? second : first;
      stack[top++] = near ? first : second;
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
  recent[0] = nearest;
  const vertices: [number, number, number] =
    [triangles[3 * nearest]!, triangles[3 * nearest + 1]!, triangles[3 * nearest + 2]!];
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
  const rise: number = (heights - normal[0] * foot[0] - normal[1] * foot[1] - normal[2] * foot[2]) / 2;
  const away: number = Math.sqrt(best);
  // No surface lies within its distance of a point, so both sides of the loft
  // stay the same all through that ball.
  const { ball } = solid;
  const dx: number = x - ball[0]!;
  const dy: number = y - ball[1]!;
  const dz: number = z - ball[2]!;
  if (dx * dx + dy * dy + dz * dz >= ball[3]!) {
    ball[0] = x;
    ball[1] = y;
    ball[2] = z;
    ball[3] = best;
    ball[4] = isInsideLoftSolid(solid, x, y, z) ? -1 : 1;
  }
  return { distance: ball[4]! * away - rise, normal, vertices, shares };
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
    const e3: number = ww > 0 ? Math.min(1, Math.max(0, (uu - uv + pv - pu) / ww)) : 0;
    const d1: number = e1 * e1 * uu - 2 * e1 * pu;
    const d2: number = e2 * e2 * vv - 2 * e2 * pv;
    const f3: number = 1 - e3;
    const d3: number = f3 * f3 * uu + 2 * f3 * e3 * uv + e3 * e3 * vv - 2 * f3 * pu - 2 * e3 * pv;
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
