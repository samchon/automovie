/** Store the projection terms for one triangle at its position in the hierarchy. */
export function writeLoftTriangleCoeffs(
  out: Float64Array, k: number,
  ax: number, ay: number, az: number,
  ux: number, uy: number, uz: number,
  vx: number, vy: number, vz: number,
): void {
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
