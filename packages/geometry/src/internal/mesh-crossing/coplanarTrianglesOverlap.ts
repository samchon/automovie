import { dominantAxis } from "./dominantAxis";
import { dropAxis } from "./dropAxis";
import { planarTrianglesOverlap } from "./planarTrianglesOverlap";
import { triangleHoldsPlane } from "./triangleHoldsPlane";

/**
 * True when two triangles lie in one plane and their areas overlap.
 *
 * Coplanarity alone is not a crossing: two triangles can share a plane and sit
 * apart. Overlap means that their interiors meet, so an exact copy overlaps,
 * while a shared corner or edge is touching. A triangle without area overlaps
 * nothing.
 *
 * Two triangles share a plane when each plane holds the other triangle within
 * the rounding of its coordinates. Both are asked, because the plane of a thin
 * triangle is uncertain about its long side. Triangles that share a point after
 * such an error have boxes at most twice the rounding apart on every axis.
 *
 * @param rounding Largest error of one coordinate in metres, from
 *   `placedCoordinateRounding`.
 */
export function coplanarTrianglesOverlap(
  first: number[][],
  second: number[][],
  rounding: number,
): boolean {
  for (let axis: number = 0; axis < 3; ++axis) {
    const a: number = first[0]![axis]!;
    const b: number = first[1]![axis]!;
    const c: number = first[2]![axis]!;
    const p: number = second[0]![axis]!;
    const q: number = second[1]![axis]!;
    const r: number = second[2]![axis]!;
    if (
      Math.min(a, b, c) - Math.max(p, q, r) > 2 * rounding ||
      Math.min(p, q, r) - Math.max(a, b, c) > 2 * rounding
    )
      return false;
  }
  if (
    !triangleHoldsPlane(first, second, rounding) ||
    !triangleHoldsPlane(second, first, rounding)
  )
    return false;
  const f0: number[] = first[0]!;
  const f1: number[] = first[1]!;
  const f2: number[] = first[2]!;
  const ux: number = f1[0]! - f0[0]!;
  const uy: number = f1[1]! - f0[1]!;
  const uz: number = f1[2]! - f0[2]!;
  const vx: number = f2[0]! - f0[0]!;
  const vy: number = f2[1]! - f0[1]!;
  const vz: number = f2[2]! - f0[2]!;
  const drop: number = dominantAxis([
    uy * vz - uz * vy,
    uz * vx - ux * vz,
    ux * vy - uy * vx,
  ]);
  return planarTrianglesOverlap(
    first.map((point: number[]): number[] => dropAxis(point, drop)),
    second.map((point: number[]): number[] => dropAxis(point, drop)),
  );
}
