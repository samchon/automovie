import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";

/*
 * Two adjacent supplied primitives define sampling locality without moving
 * points or inventing a length tolerance.
 */
export function triangulateSolidBoundaryLocality(
  corners: readonly ITriangulateSolidBoundaryCorner[],
): number {
  let limit: number = 0;
  for (let k: number = 0; k < corners.length; k++) {
    const a: number = corners[k]!.point[1];
    const b: number = corners[(k + 1) % corners.length]!.point[1];
    const c: number = corners[(k + 2) % corners.length]!.point[1];
    limit = Math.max(limit, Math.abs(b - a) + Math.abs(c - b));
  }
  return limit;
}
