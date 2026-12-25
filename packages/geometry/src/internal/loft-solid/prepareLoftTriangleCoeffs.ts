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
    const uu: number = ux * ux + uy * uy + uz * uz;
    const uv: number = ux * vx + uy * vy + uz * vz;
    const vv: number = vx * vx + vy * vy + vz * vz;
    const area: number = uu * vv - uv * uv;
    const ww: number = uu - 2 * uv + vv;
    const o: number = k << 4;
    out[o] = ax;
    out[o + 1] = ay;
    out[o + 2] = az;
    out[o + 3] = ux;
    out[o + 4] = uy;
    out[o + 5] = uz;
    out[o + 6] = vx;
    out[o + 7] = vy;
    out[o + 8] = vz;
    out[o + 9] = uu;
    out[o + 10] = uv;
    out[o + 11] = vv;
    out[o + 12] = area;
    out[o + 13] = ww;
    out[o + 14] = uu - uv;
  }
  return out;
}
