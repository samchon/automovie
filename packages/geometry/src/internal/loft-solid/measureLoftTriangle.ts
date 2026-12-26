import type { ILoftSolid } from "./ILoftSolid";
import { projectLoftEdges } from "./projectLoftEdges";

/** Project a triangle when the solid has no prepared edge coefficients. */
export function measureLoftTriangle(
  { positions, triangles }: ILoftSolid,
  k: number,
  x: number,
  y: number,
  z: number,
  shared: Float64Array,
  byLength: boolean = false,
): number {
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
  return projectLoftEdges(px, py, pz, ux, uy, uz, vx, vy, vz, shared, Infinity, byLength);
}
