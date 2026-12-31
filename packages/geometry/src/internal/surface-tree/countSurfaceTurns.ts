import { orient2d } from "../binary64/orient2d";
import { orient3d } from "../binary64/orient3d";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { isOnTriangle } from "./isOnTriangle";

/**
 * How often a closed surface goes round a point: 1 inside a body, 0 outside it, more where
 * bodies lie in one another, and negative inside one that is turned inside out.
 *
 * A ray along +X counts the triangles that it leaves through and takes off those that it
 * enters by. The point in the plane of Y and Z is told from the edges of a triangle by exact
 * signs, and one on an edge belongs to one of the two triangles there, so the ray may meet
 * edges, corners and level faces. A point on a triangle belongs to no side, also on one along
 * the ray and on an edge that the count leaves to the neighbour. A triangle without an area
 * holds the points of its segment.
 *
 * @reference D. Sunday, "Inclusion of a point in a polygon", geomalgorithms.com, 2001, the
 *   rule of the upward and the downward edge
 *
 * @param tree Of a surface in which each edge is run through as often one way as the other.
 *   Of any other the number says nothing.
 * @returns The number, or null for a point that lies on the surface.
 */
export function countSurfaceTurns(
  { box, leftChild, rightChild, first, span, corner }: IRayHierarchy,
  x: number,
  y: number,
  z: number,
): number | null {
  if (leftChild.length === 0) return 0;
  const stack: number[] = [0];
  let turns: number = 0;
  while (stack.length !== 0) {
    const node: number = stack.pop()!;
    const b: number = 6 * node;
    if (
      x > box[b + 3]! ||
      y < box[b + 1]! || y > box[b + 4]! ||
      z < box[b + 2]! || z > box[b + 5]!
    )
      continue;
    if (leftChild[node]! >= 0) {
      stack.push(leftChild[node]!, rightChild[node]!);
      continue;
    }
    const end: number = first[node]! + span[node]!;
    for (let k: number = first[node]!; k < end; ++k) {
      const at: number = 9 * k;
      const round: number = pass(at, at + 3) + pass(at + 3, at + 6) + pass(at + 6, at);
      if (round === 0) {
        // The ray misses this triangle or runs along it, and the point can still lie on it.
        if (isOnTriangle(corner, at, x, y, z)) return null;
        continue;
      }
      const behind: number = orient3d(
        corner[at]!,
        corner[at + 1]!,
        corner[at + 2]!,
        corner[at + 3]!,
        corner[at + 4]!,
        corner[at + 5]!,
        corner[at + 6]!,
        corner[at + 7]!,
        corner[at + 8]!,
        x,
        y,
        z,
      );
      if (behind === 0) return null;
      if (behind > 0 === round > 0) turns += round;
    }
  }
  return turns;

  /** 1 or -1 for an edge that passes the point upward on its left or downward on its right. */
  function pass(from: number, to: number): number {
    const fy: number = corner[from + 1]!;
    const ty: number = corner[to + 1]!;
    const upward: boolean = fy <= y && ty > y;
    if (!upward && !(ty <= y && fy > y)) return 0;
    const side: number = orient2d(fy, corner[from + 2]!, ty, corner[to + 2]!, y, z);
    return upward ? (side > 0 ? 1 : 0) : side < 0 ? -1 : 0;
  }
}
