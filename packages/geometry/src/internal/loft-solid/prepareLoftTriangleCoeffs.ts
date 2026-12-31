import { writeLoftTriangleCoeffs } from "./writeLoftTriangleCoeffs";

/**
 * Number of `Float64` coefficients packed per triangle by
 * {@link prepareLoftTriangleCoeffs}:
 * `[ax, ay, az, ux, uy, uz, vx, vy, vz, uu, uv, vv, area, ww, uu - uv, 0]`.
 *
 * Power-of-two stride (`16`, shift `<< 4`) enables bit-identical projection in
 * `readLoftSolid` without re-reading vertex indices or recomputing edge/Gram
 * terms on every query.
 */
export function prepareLoftTriangleCoeffs(
  positions: Float64Array,
  triangles: Int32Array,
): Float64Array {
  const count: number = triangles.length / 3;
  const out: Float64Array = new Float64Array(count * 16);
  for (let k: number = 0; k < count; ++k) {
    const t: number = 3 * k;
    const a: number = 3 * triangles[t]!;
    const b: number = 3 * triangles[t + 1]!;
    const c: number = 3 * triangles[t + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const ux: number = positions[b]! - ax;
    const uy: number = positions[b + 1]! - ay;
    const uz: number = positions[b + 2]! - az;
    const vx: number = positions[c]! - ax;
    const vy: number = positions[c + 1]! - ay;
    const vz: number = positions[c + 2]! - az;
    writeLoftTriangleCoeffs(out, k, ax, ay, az, ux, uy, uz, vx, vy, vz);
  }
  return out;
}
