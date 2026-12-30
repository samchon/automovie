import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { exactTriangleWitness } from "../triangle-geometry/exactTriangleWitness";
import { needsExactSurfaceWeights } from "./needsExactSurfaceWeights";
import { surfaceBoxDistance } from "./surfaceBoxDistance";
import { surfaceProjectionError } from "./surfaceProjectionError";
import { withinSurfaceRadius } from "./withinSurfaceRadius";
import { writeSurfaceWeights } from "./writeSurfaceWeights";

/**
 * Visit each triangle of a tree that comes within a distance of a point.
 *
 * @reference C. Ericson, "Real-Time Collision Detection", 2005, section 5.1.5, the point of a triangle nearest to a point
 *
 * @param reach Metres. A triangle just this far is visited.
 * @param visit Takes the place of a triangle in the order of the tree and the weights of its
 *   corners at the point nearest to the given one, which hold until the next visit. Returns
 *   whether the walk goes on.
 * @returns Whether every such triangle was visited.
 */
export function visitSurfaceWithin(
  { box, leftChild, rightChild, first, span, order, corner }: IRayHierarchy,
  [x, y, z]: readonly [number, number, number],
  reach: number,
  visit: (place: number, weights: Readonly<Float64Array>) => boolean,
): boolean {
  if (order.length === 0 || reach < 0) return true;
  const squared: number = reach * reach;
  const rounding: number = Number.EPSILON * squared + Number.MIN_VALUE;
  const upper: number = squared + rounding;
  const lower: number = squared === Infinity ? Number.MAX_VALUE : squared - rounding;
  const weights: Float64Array = new Float64Array(3);
  const values: number[] = [];
  const grid: bigint[] = [];
  const open: number[] = [0];
  while (open.length !== 0) {
    const node: number = open.pop()!;
    if (surfaceBoxDistance(box, node, x, y, z) > upper) continue;
    if (leftChild[node]! >= 0) {
      open.push(rightChild[node]!, leftChild[node]!);
      continue;
    }
    const end: number = first[node]! + span[node]!;
    for (let k: number = first[node]!; k < end; ++k) {
      const c: number = 9 * k;
      const away: number = closestPointOnTriangle(
        x,
        y,
        z,
        corner[c]!,
        corner[c + 1]!,
        corner[c + 2]!,
        corner[c + 3]!,
        corner[c + 4]!,
        corner[c + 5]!,
        corner[c + 6]!,
        corner[c + 7]!,
        corner[c + 8]!,
        weights,
      );
      const ax: number = corner[c]!, ay: number = corner[c + 1]!, az: number = corner[c + 2]!;
      const error: number = surfaceProjectionError(
        x - ax, y - ay, z - az,
        corner[c + 3]! - ax, corner[c + 4]! - ay, corner[c + 5]! - az,
        corner[c + 6]! - ax, corner[c + 7]! - ay, corner[c + 8]! - az,
        weights,
      );
      if (away - error > upper) continue;
      // Use the same edge shares as a nearest search on this triangle.
      // Overlapping distance bounds also need the exact radius comparison.
      const refine: boolean = needsExactSurfaceWeights(away, error, weights[0]!, weights[1]!, weights[2]!);
      if (refine || away + error >= lower) {
        const exact = exactTriangleWitness(corner, c, c + 3, c + 6, x, y, z, values, grid);
        if (reach !== Infinity && !withinSurfaceRadius(exact, reach)) continue;
        if (refine) writeSurfaceWeights(exact, weights);
      }
      if (!visit(k, weights)) return false;
    }
  }
  return true;
}
