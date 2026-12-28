import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";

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
  const weights: Float64Array = new Float64Array(3);
  const open: number[] = [0];
  while (open.length !== 0) {
    const node: number = open.pop()!;
    const at: number = 6 * node;
    const dx: number = Math.max(box[at]! - x, 0, x - box[at + 3]!);
    const dy: number = Math.max(box[at + 1]! - y, 0, y - box[at + 4]!);
    const dz: number = Math.max(box[at + 2]! - z, 0, z - box[at + 5]!);
    if (dx * dx + dy * dy + dz * dz > squared) continue;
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
      if (away <= squared && !visit(k, weights)) return false;
    }
  }
  return true;
}
