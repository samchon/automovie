import { COPLANAR_DISTANCE } from "./COPLANAR_DISTANCE";
import { dominantAxis } from "./dominantAxis";
import { dropAxis } from "./dropAxis";
import { planarTrianglesOverlap } from "./planarTrianglesOverlap";

/**
 * True when two triangles lie in one plane and their areas overlap.
 *
 * Coplanarity alone is not a crossing: two triangles can share a plane and sit
 * apart. Overlap means that their interiors meet, so an exact copy overlaps,
 * while a shared corner or edge is touching. Normals shorter than 1e-15 never
 * count, and plane distances below 1e-9 count as in-plane.
 */
export function coplanarTrianglesOverlap(
  first: number[][],
  second: number[][],
): boolean {
  // The rejection almost every candidate takes, written out as scalars.
  const f0: number[] = first[0]!;
  const f1: number[] = first[1]!;
  const f2: number[] = first[2]!;
  const ux: number = f1[0]! - f0[0]!;
  const uy: number = f1[1]! - f0[1]!;
  const uz: number = f1[2]! - f0[2]!;
  const vx: number = f2[0]! - f0[0]!;
  const vy: number = f2[1]! - f0[1]!;
  const vz: number = f2[2]! - f0[2]!;
  const nx: number = uy * vz - uz * vy;
  const ny: number = uz * vx - ux * vz;
  const nz: number = ux * vy - uy * vx;
  const n2: number = nx * nx + ny * ny + nz * nz;
  const length: number =
    n2 > 1e-200 && n2 < 1e200 ? Math.sqrt(n2) : Math.hypot(nx, ny, nz);
  if (length < 1e-15) return false;
  for (const point of second)
    if (
      Math.abs(
        ((point[0]! - f0[0]!) * nx +
          (point[1]! - f0[1]!) * ny +
          (point[2]! - f0[2]!) * nz) /
          length,
      ) >= COPLANAR_DISTANCE
    )
      return false;
  const drop: number = dominantAxis([nx, ny, nz]);
  return planarTrianglesOverlap(
    first.map((point: number[]): number[] => dropAxis(point, drop)),
    second.map((point: number[]): number[] => dropAxis(point, drop)),
  );
}
