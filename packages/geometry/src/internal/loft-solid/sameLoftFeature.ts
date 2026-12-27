import type { ILoftSolid } from "./ILoftSolid";

/**
 * Certify a common edge or vertex of two incident faces before comparing quotients.
 *
 * A vertex minimizes distance on a triangle when the query direction has
 * nonpositive dot products with both incident edges. Test the directions
 * on the original points, since a rounded share alone cannot prove a tie.
 */
export function sameLoftFeature(
  { positions, triangles }: Pick<ILoftSolid, "positions" | "triangles">, k: number, nearest: number,
  x: number, y: number, z: number, s: number, t: number, u: number, v: number,
): boolean {
  const a: number = s === 0
    ? t === 0
      ? 0
      : t === 1
        ? 2
        : -1
    : s === 1 && t === 0
      ? 1
      : -1;
  const b: number = u === 0
    ? v === 0
      ? 0
      : v === 1
        ? 2
        : -1
    : u === 1 && v === 0
      ? 1
      : -1;
  if (a < 0 || b < 0) {
    // A zero share suggests a common segment. Its projection must lie
    // between the endpoints and behind both opposite corners.
    const c: number = t === 0 ? 2 : s === 0 ? 1 : s === 1 - t ? 0 : -1;
    const d: number = v === 0 ? 2 : u === 0 ? 1 : u === 1 - v ? 0 : -1;
    if (c < 0 || d < 0) return false;
    const i: number = triangles[3 * k + (c + 1) % 3]!;
    const j: number = triangles[3 * k + (c + 2) % 3]!;
    const f: number = triangles[3 * nearest + (d + 1) % 3]!;
    const g: number = triangles[3 * nearest + (d + 2) % 3]!;
    if ((i !== f || j !== g) && (i !== g || j !== f)) return false;
    const ax: number = positions[3 * i]!;
    const ay: number = positions[3 * i + 1]!;
    const az: number = positions[3 * i + 2]!;
    const px: number = x - ax, py: number = y - ay, pz: number = z - az;
    const ux: number = positions[3 * j]! - ax;
    const uy: number = positions[3 * j + 1]! - ay;
    const uz: number = positions[3 * j + 2]! - az;
    const uu: number = ux * ux + uy * uy + uz * uz;
    const pu: number = px * ux + py * uy + pz * uz;
    const scale: number = uu + px * px + py * py + pz * pz;
    const error: number = 16 * Number.EPSILON * scale + 16 * Number.MIN_VALUE;
    const interior: boolean = pu > error && pu < uu - error;
    if (!interior) return false;
    for (let face: number = 0; face < 2; ++face) {
      const o: number = 3 *
        triangles[face === 0 ? 3 * k + c : 3 * nearest + d]!;
      const vx: number = positions[o]! - ax;
      const vy: number = positions[o + 1]! - ay;
      const vz: number = positions[o + 2]! - az;
      const pv: number = px * vx + py * vy + pz * vz;
      const uv: number = ux * vx + uy * vy + uz * vz;
      const total: number = scale + vx * vx + vy * vy + vz * vz;
      // Cauchy-Schwarz bounds each dot and its absolute term sum by total.
      // Allow 16 eps per dot and 64 for the difference of the two products.
      const bound: number = 64 * Number.EPSILON * total * total +
        64 * Number.MIN_VALUE;
      if (pv * uu - pu * uv < -bound) continue;
      return false;
    }
    return true;
  }
  const vertex: number = triangles[3 * k + a]!;
  if (vertex !== triangles[3 * nearest + b]) return false;
  const ax: number = positions[3 * vertex]!;
  const ay: number = positions[3 * vertex + 1]!;
  const az: number = positions[3 * vertex + 2]!;
  const px: number = x - ax;
  const py: number = y - ay;
  const pz: number = z - az;
  if (px === 0 && py === 0 && pz === 0) return true;
  for (let face: number = 0; face < 2; ++face) {
    const start: number = 3 * (face === 0 ? k : nearest);
    for (let i: number = start; i < start + 3; ++i) {
      const id: number = triangles[i]!;
      if (id === vertex) continue;
      const ux: number = positions[3 * id]! - ax;
      const uy: number = positions[3 * id + 1]! - ay;
      const uz: number = positions[3 * id + 2]! - az;
      // A displacement normal to a flat fan can have an exact zero
      // along every edge. A rounded product alone cannot prove this.
      if (
        (px === 0 ||
        ux === 0) &&
        (py === 0 ||
        uy === 0) &&
        (pz === 0 ||
        uz === 0)
      )
        continue;
      const dx: number = px * ux;
      const dy: number = py * uy;
      const dz: number = pz * uz;
      // Each term includes two subtractions, a product and up to two sums.
      const error: number = 8 * Number.EPSILON * (Math.abs(dx) +
        Math.abs(dy) +
        Math.abs(dz))
        + 8 * Number.MIN_VALUE;
      if (dx + dy + dz < -error) continue;
      return false;
    }
  }
  return true;
}
