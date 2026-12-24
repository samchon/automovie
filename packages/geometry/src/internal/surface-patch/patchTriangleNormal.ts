import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Read a triangle's doubled area vector. */
export function patchTriangleNormal(
  positions: readonly number[],
  a: number,
  b: number,
  c: number,
): AutoMovieVector3Tuple {
  const x: number = positions[3 * a]!;
  const y: number = positions[3 * a + 1]!;
  const z: number = positions[3 * a + 2]!;
  const ux: number = positions[3 * b]! - x;
  const uy: number = positions[3 * b + 1]! - y;
  const uz: number = positions[3 * b + 2]! - z;
  const vx: number = positions[3 * c]! - x;
  const vy: number = positions[3 * c + 1]! - y;
  const vz: number = positions[3 * c + 2]! - z;
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
}
