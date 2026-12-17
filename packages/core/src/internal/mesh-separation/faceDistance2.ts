/**
 * Squared distance from the point at `p[at..at+2]` to the interior of triangle
 * `t`, or Infinity when the point does not project inside it or the triangle
 * has no area; its edges answer those cases.
 */
export function faceDistance2(
  p: Float64Array,
  at: number,
  t: Float64Array,
): number {
  const abx: number = t[3]! - t[0]!;
  const aby: number = t[4]! - t[1]!;
  const abz: number = t[5]! - t[2]!;
  const acx: number = t[6]! - t[0]!;
  const acy: number = t[7]! - t[1]!;
  const acz: number = t[8]! - t[2]!;
  const nx: number = aby * acz - abz * acy;
  const ny: number = abz * acx - abx * acz;
  const nz: number = abx * acy - aby * acx;
  const nn: number = nx * nx + ny * ny + nz * nz;
  if (nn === 0) return Infinity;
  for (let corner: number = 0; corner < 3; ++corner) {
    const s: number = corner * 3;
    const e: number = ((corner + 1) % 3) * 3;
    const ex: number = t[e]! - t[s]!;
    const ey: number = t[e + 1]! - t[s + 1]!;
    const ez: number = t[e + 2]! - t[s + 2]!;
    const qx: number = p[at]! - t[s]!;
    const qy: number = p[at + 1]! - t[s + 1]!;
    const qz: number = p[at + 2]! - t[s + 2]!;
    const side: number =
      (ey * qz - ez * qy) * nx +
      (ez * qx - ex * qz) * ny +
      (ex * qy - ey * qx) * nz;
    if (side < 0) return Infinity;
  }
  const offset: number =
    (p[at]! - t[0]!) * nx +
    (p[at + 1]! - t[1]!) * ny +
    (p[at + 2]! - t[2]!) * nz;
  return (offset * offset) / nn;
}
