import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import type { INearestSurfaceLimits } from "./INearestSurfaceLimits";
import type { INearestSurfacePoint } from "./INearestSurfacePoint";

/**
 * Prepare the search for the point of a surface nearest to any point.
 *
 * Any set of triangles serves, for no sign is read: it may be open, in pieces
 * or part of a larger mesh. With `facing`, a triangle without area shows no side
 * and is passed over. The positions are copied, so a surface that has moved is
 * prepared again. `createSignedMeshQuery` also tells the side of the point.
 *
 * @param positions Flat XYZ triples.
 * @param indices Three vertex indices per triangle.
 * @returns The nearest point, or null where no triangle meets the limits.
 */
export function prepareNearestSurfacePoint(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): (
  point: ArrayLike<number>,
  limits?: INearestSurfaceLimits,
) => INearestSurfacePoint | null {
  const { box, leftChild, rightChild, first, span, order, corner }: ReturnType<
    typeof buildRayHierarchy
  > = buildRayHierarchy(positions, indices);
  const weights: Float64Array = new Float64Array(3);

  /** The squared distance to a node's box, zero inside it. */
  function away(node: number, x: number, y: number, z: number): number {
    const at: number = 6 * node;
    const dx: number = Math.max(box[at]! - x, 0, x - box[at + 3]!);
    const dy: number = Math.max(box[at + 1]! - y, 0, y - box[at + 4]!);
    const dz: number = Math.max(box[at + 2]! - z, 0, z - box[at + 5]!);
    return dx * dx + dy * dy + dz * dz;
  }
  function shows(
    at: number,
    { normal, cosine }: NonNullable<INearestSurfaceLimits["facing"]>,
  ): boolean {
    const ux: number = corner[at + 3]! - corner[at]!;
    const uy: number = corner[at + 4]! - corner[at + 1]!;
    const uz: number = corner[at + 5]! - corner[at + 2]!;
    const vx: number = corner[at + 6]! - corner[at]!;
    const vy: number = corner[at + 7]! - corner[at + 1]!;
    const vz: number = corner[at + 8]! - corner[at + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const length: number = hypotBinary64(nx, ny, nz);
    return (
      length > 0 &&
      nx * normal[0]! + ny * normal[1]! + nz * normal[2]! >= cosine * length
    );
  }

  return (
    point: ArrayLike<number>,
    { within = Infinity, facing }: INearestSurfaceLimits = {},
  ): INearestSurfacePoint | null => {
    const x: number = point[0]!;
    const y: number = point[1]!;
    const z: number = point[2]!;
    let least: number = within < 0 ? -1 : within * within;
    let found: INearestSurfacePoint | null = null;
    const open: number[] = order.length === 0 ? [] : [0];
    while (open.length > 0) {
      const node: number = open.pop()!;
      if (away(node, x, y, z) > least) continue;
      const left: number = leftChild[node]!;
      if (left >= 0) {
        const right: number = rightChild[node]!;
        // The nearer child is looked at first, so it narrows the search.
        if (away(left, x, y, z) <= away(right, x, y, z)) open.push(right, left);
        else open.push(left, right);
        continue;
      }
      for (let k: number = first[node]!; k < first[node]! + span[node]!; ++k) {
        const at: number = 9 * k;
        if (facing !== undefined && !shows(at, facing)) continue;
        const squared: number = closestPointOnTriangle(
          x,
          y,
          z,
          corner[at]!,
          corner[at + 1]!,
          corner[at + 2]!,
          corner[at + 3]!,
          corner[at + 4]!,
          corner[at + 5]!,
          corner[at + 6]!,
          corner[at + 7]!,
          corner[at + 8]!,
          weights,
        );
        if (
          squared > least ||
          (squared === least && found !== null && order[k]! > found.triangle)
        )
          continue;
        const [a, b, c]: Float64Array = weights;
        least = squared;
        found = {
          triangle: order[k]!,
          weights: [a!, b!, c!],
          point: [0, 1, 2].map(
            (axis: number): number =>
              a! * corner[at + axis]! +
              b! * corner[at + 3 + axis]! +
              c! * corner[at + 6 + axis]!,
          ) as [number, number, number],
          distance: Math.sqrt(squared),
        };
      }
    }
    return found;
  };
}
