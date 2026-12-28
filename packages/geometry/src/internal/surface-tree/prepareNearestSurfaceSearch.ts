import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { INearestSurfaceLimits } from "../mesh-nearest/INearestSurfaceLimits";
import type { INearestSurfacePoint } from "../mesh-nearest/INearestSurfacePoint";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";

/**
 * Prepare the search for the point of a surface nearest to any point, in the tree of its
 * triangles.
 *
 * The tree is read at each search, so the search stays good when `poseRayHierarchy` moves
 * the surface. Any set of triangles serves, for no sign is read: it may be open, in pieces
 * or part of a larger mesh. With `facing`, a triangle without area shows no side and is
 * passed over.
 *
 * @returns The nearest point, or null where no triangle meets the limits.
 */
export function prepareNearestSurfaceSearch(
  { box, leftChild, rightChild, first, span, order, corner }: IRayHierarchy,
): (
  point: ArrayLike<number>,
  limits?: INearestSurfaceLimits,
) => INearestSurfacePoint | null {
  const weights: Float64Array = new Float64Array(3);
  let previous: number = -1;
  let openNodes: Int32Array = new Int32Array(64);
  let openDists: Float64Array = new Float64Array(64);

  /** The squared distance to a node's box, zero inside it. */
  function away(node: number, x: number, y: number, z: number): number {
    const at: number = 6 * node;
    const dx: number = Math.max(box[at]! - x, 0, x - box[at + 3]!);
    const dy: number = Math.max(box[at + 1]! - y, 0, y - box[at + 4]!);
    const dz: number = Math.max(box[at + 2]! - z, 0, z - box[at + 5]!);
    return dx * dx + dy * dy + dz * dz;
  }

  function open(at: number, node: number, distance: number): void {
    if (at === openNodes.length) {
      const nodes: Int32Array = new Int32Array(2 * at);
      nodes.set(openNodes);
      openNodes = nodes;
      const distances: Float64Array = new Float64Array(2 * at);
      distances.set(openDists);
      openDists = distances;
    }
    openNodes[at] = node;
    openDists[at] = distance;
  }

  return (
    point: ArrayLike<number>,
    limits?: INearestSurfaceLimits,
  ): INearestSurfacePoint | null => {
    // Snapshot all external ArrayLike reads before touching closure-owned scratch.
    const x: number = point[0]!;
    const y: number = point[1]!;
    const z: number = point[2]!;
    const within: number = limits?.within ?? Infinity;
    const enough: number = limits?.enough ?? -1;
    const enoughSquared: number = enough < 0 ? -1 : enough * enough;
    const facing: INearestSurfaceLimits["facing"] = limits?.facing;
    const hasFacing: boolean = facing !== undefined;
    const fnx: number = hasFacing ? facing!.normal[0]! : 0;
    const fny: number = hasFacing ? facing!.normal[1]! : 0;
    const fnz: number = hasFacing ? facing!.normal[2]! : 0;
    const fcos: number = hasFacing ? facing!.cosine : 0;

    if (order.length === 0) return null;
    let least: number = within < 0 ? -1 : within * within;
    const rootDist: number = away(0, x, y, z);
    if (rootDist > least) return null;

    let bestTriangle: number = -1;
    let bestAt: number = 0;
    let bestA: number = 0;
    let bestB: number = 0;
    let bestC: number = 0;

    // A previous witness is only a candidate. Remeasure it with the
    // current point and limits, then visit every box that can tie it.
    const seed: number = previous;
    if (seed >= 0) consider(seed);

    function consider(k: number): void {
      const at: number = 9 * k;
      const ax: number = corner[at]!;
      const ay: number = corner[at + 1]!;
      const az: number = corner[at + 2]!;
      const bx: number = corner[at + 3]!;
      const by: number = corner[at + 4]!;
      const bz: number = corner[at + 5]!;
      const cx: number = corner[at + 6]!;
      const cy: number = corner[at + 7]!;
      const cz: number = corner[at + 8]!;
      if (hasFacing) {
        const ux: number = bx - ax;
        const uy: number = by - ay;
        const uz: number = bz - az;
        const vx: number = cx - ax;
        const vy: number = cy - ay;
        const vz: number = cz - az;
        const nx: number = uy * vz - uz * vy;
        const ny: number = uz * vx - ux * vz;
        const nz: number = ux * vy - uy * vx;
        const length: number = hypotBinary64(nx, ny, nz);
        if (!(length > 0 && nx * fnx + ny * fny + nz * fnz >= fcos * length))
          return;
      }
      const squared: number = closestPointOnTriangle(
        x,
        y,
        z,
        ax,
        ay,
        az,
        bx,
        by,
        bz,
        cx,
        cy,
        cz,
        weights,
      );
      const tri: number = order[k]!;
      if (
        squared > least ||
        (squared === least && bestTriangle !== -1 && tri > bestTriangle)
      )
        return;
      least = squared;
      bestTriangle = tri;
      bestAt = at;
      bestA = weights[0]!;
      bestB = weights[1]!;
      bestC = weights[2]!;
    }

    let top: number = 0;
    open(top++, 0, rootDist);
    while (top > 0) {
      if (bestTriangle !== -1 && least <= enoughSquared) break;
      --top;
      if (openDists[top]! > least) continue;
      const node: number = openNodes[top]!;
      const left: number = leftChild[node]!;
      if (left >= 0) {
        const right: number = rightChild[node]!;
        const leftDist: number = away(left, x, y, z);
        const rightDist: number = away(right, x, y, z);
        // The nearer child is looked at first, so it narrows the search.
        if (leftDist <= rightDist) {
          if (rightDist <= least) open(top++, right, rightDist);
          if (leftDist <= least) open(top++, left, leftDist);
        } else {
          if (leftDist <= least) open(top++, left, leftDist);
          if (rightDist <= least) open(top++, right, rightDist);
        }
        continue;
      }
      const start: number = first[node]!;
      const end: number = start + span[node]!;
      for (let k: number = start; k < end; ++k) if (k !== seed) consider(k);
    }
    previous = bestTriangle === -1 ? -1 : bestAt / 9;
    if (bestTriangle === -1) return null;
    return {
      triangle: bestTriangle,
      weights: [bestA, bestB, bestC],
      point: [
        bestA * corner[bestAt]! +
          bestB * corner[bestAt + 3]! +
          bestC * corner[bestAt + 6]!,
        bestA * corner[bestAt + 1]! +
          bestB * corner[bestAt + 4]! +
          bestC * corner[bestAt + 7]!,
        bestA * corner[bestAt + 2]! +
          bestB * corner[bestAt + 5]! +
          bestC * corner[bestAt + 8]!,
      ],
      distance: Math.sqrt(least),
    };
  };
}
