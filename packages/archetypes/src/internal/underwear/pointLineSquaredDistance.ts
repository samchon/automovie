/**
 * Squared distance from the point at `x[p]` to the line through `x[a]` and
 * `x[b]`, each an XYZ offset into `x`.
 *
 * |(a - p) × (b - p)|² / |b - a|², the 3D `point_line_distance` of IPC
 * Toolkit (MIT, commit 3a040dd2062cdbf06ca916b76843f6bc2ccd7c22,
 * `src/ipc/distance/point_line.hpp`). A degenerate line has no distance.
 */
export function pointLineSquaredDistance(
  x: ArrayLike<number>,
  p: number,
  a: number,
  b: number,
): number {
  const ux: number = x[a]! - x[p]!;
  const uy: number = x[a + 1]! - x[p + 1]!;
  const uz: number = x[a + 2]! - x[p + 2]!;
  const vx: number = x[b]! - x[p]!;
  const vy: number = x[b + 1]! - x[p + 1]!;
  const vz: number = x[b + 2]! - x[p + 2]!;
  const cx: number = uy * vz - uz * vy;
  const cy: number = uz * vx - ux * vz;
  const cz: number = ux * vy - uy * vx;
  const ex: number = x[b]! - x[a]!;
  const ey: number = x[b + 1]! - x[a + 1]!;
  const ez: number = x[b + 2]! - x[a + 2]!;
  return (cx * cx + cy * cy + cz * cz) / (ex * ex + ey * ey + ez * ez);
}
