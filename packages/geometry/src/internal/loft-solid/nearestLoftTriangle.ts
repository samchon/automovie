import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftExactWitness } from "./ILoftExactWitness";
import type { ILoftSolid } from "./ILoftSolid";
import { compareLoftWitness } from "./compareLoftWitness";
import { containsLoftReach } from "./containsLoftReach";
import { loftBoxDistance } from "./loftBoxDistance";
import { loftBoxInReach } from "./loftBoxInReach";
import { measureLoftTriangle } from "./measureLoftTriangle";
import { nearestLoftTriangleByLength } from "./nearestLoftTriangleByLength";
import { needsLoftLength } from "./needsLoftLength";
import { projectLoftTriangle } from "./projectLoftTriangle";
import { refineLoftBoxDistance } from "./refineLoftBoxDistance";
import { searchLoftSubtree } from "./searchLoftSubtree";

interface INearestScratch {
  readonly stack: Int32Array;
  readonly least: Float64Array;
  readonly shared: Float64Array;
  readonly winners: (ILoftExactWitness | undefined)[];
}

// Depth-indexed scratch frames isolate reentrant callers cleanly.
const nearestFrames: INearestScratch[] = [];
let nearestDepth: number = 0;

/**
 * Find the nearest triangle index of a lofted solid within `limit` (expanded by
 * `solid.rise`), writing `[bestDistSq, s1, s2]` to `out`.
 *
 * Returns:
 * - `>= 0`: index of the nearest triangle (breaking exact ties by lowest index).
 * - `-1`: no triangle lies within `limit`, and the point was not outside the root AABB.
 * - `-2`: early rejection by the exact open-radius test at the root,
 *   meaning the point is strictly outside the root AABB (winding === 0) with no hit.
 */
export function nearestLoftTriangle(
  part: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "leaves" | "reach" | "hint">,
  x: number,
  y: number,
  z: number,
  limit: number,
  out: Float64Array,
  vertices: Pick<ILoftSolid, "positions" | "triangles"> = part.solid,
): number {
  const { solid, root, middle, leaves, reach: prunedReach, hint } = part;
  if (root === null) return -1;
  // The curved surface stands off its triangles by the rise at most.
  const reach: number = (limit > 0 ? limit : 0) + solid.rise;
  const limit2: number = reach * reach;
  if (needsLoftLength(solid.bounds, x, y, z, reach, limit2))
    return nearestLoftTriangleByLength(solid, root, hint ?? -1, x, y, z, reach, out);
  const bounds: Float64Array = solid.bounds;
  // Early root AABB reject: strictly outside root AABB implies winding === 0 and no nearby triangle.
  const checkRoot: boolean = limit < Infinity && reach > 0;
  const rootDistance: number = checkRoot
    ? loftBoxDistance(bounds, 0, x, y, z)
    : 0;
  if (
    checkRoot &&
    !loftBoxInReach(bounds, 0, x, y, z, reach, limit2, rootDistance)
  )
    return -2;
  const { nodes, triangleCoeffs } = solid;
  const slabs: Float64Array | undefined = solid.nodeSlabs;
  const { stack, least, shared, winners } = acquireNearestFrame(nearestDepth++);
  try {
    let best: number = limit2;
    let ceiling: number = best +
      (8 * Number.EPSILON * best +
      8 * Number.MIN_VALUE);
    let nearest: number = -1;
    let s1: number = 0;
    let s2: number = 0;

    // Seed the upper bound from the parent cell's nearest triangle (exact, bit-identical tie order),
    // and record it so the leaf scan never re-evaluates it a second time.
    const evaluatedHint: number = hint !== undefined && hint >= 0 ? hint : -1;
    if (evaluatedHint >= 0) {
      const d: number =
        triangleCoeffs !== undefined
          ? projectLoftTriangle(
              solid,
              triangleCoeffs,
              evaluatedHint,
              x,
              y,
              z,
              limit2,
              ceiling,
              shared,
            )
          : measureLoftTriangle(solid, evaluatedHint, x, y, z, shared, limit2);
      if (
        compareLoftWitness(
          vertices,
          evaluatedHint,
          x,
          y,
          z,
          reach,
          d,
          best,
          ceiling,
          nearest,
          s1,
          s2,
          shared,
          winners,
          0,
        )
      ) {
        best = d;
        ceiling =
          best + (8 * Number.EPSILON * best +
          8 * Number.MIN_VALUE) + shared[0]!;
        nearest = evaluatedHint;
        s1 = shared[1]!;
        s2 = shared[2]!;
      }
    }

    let canUseLeaves: boolean = false;
    if (
      limit < Infinity &&
      leaves !== undefined &&
      middle !== undefined &&
      prunedReach !== undefined &&
      prunedReach >= reach
    ) {
      canUseLeaves = containsLoftReach(middle, x, y, z, prunedReach - reach);
    }
    if (canUseLeaves) {
      for (let i: number = 0; i < leaves!.length; ++i) {
        const leaf: number = leaves![i]!;
        let leafDist: number = loftBoxDistance(bounds, leaf, x, y, z);
        if (leafDist > ceiling) continue;
        if (slabs !== undefined) {
          const s: number = 5 * leaf;
          if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0) {
            leafDist =
              refineLoftBoxDistance(slabs, s, bounds, leaf, x, y, z, leafDist, ceiling);
            if (leafDist > ceiling) continue;
          }
        }
        const first: number = nodes[2 * leaf]!;
        const end: number = first - nodes[2 * leaf + 1]!;
        if (triangleCoeffs !== undefined) {
          for (let k: number = first; k < end; ++k) {
            if (k === evaluatedHint) continue;
            const d: number = projectLoftTriangle(
              solid,
              triangleCoeffs,
              k,
              x,
              y,
              z,
              limit2,
              ceiling,
              shared,
            );
            if (
              compareLoftWitness(
                vertices,
                k,
                x,
                y,
                z,
                reach,
                d,
                best,
                ceiling,
                nearest,
                s1,
                s2,
                shared,
                winners,
                0,
              )
            ) {
              best = d;
              ceiling =
                best + (8 * Number.EPSILON * best +
                8 * Number.MIN_VALUE) + shared[0]!;
              nearest = k;
              s1 = shared[1]!;
              s2 = shared[2]!;
            }
          }
        } else {
          for (let k: number = first; k < end; ++k) {
            if (k === evaluatedHint) continue;
            const d: number = measureLoftTriangle(
              solid,
              k,
              x,
              y,
              z,
              shared,
              limit2,
            );
            if (
              compareLoftWitness(
                vertices,
                k,
                x,
                y,
                z,
                reach,
                d,
                best,
                ceiling,
                nearest,
                s1,
                s2,
                shared,
                winners,
                0,
              )
            ) {
              best = d;
              ceiling =
                best + (8 * Number.EPSILON * best +
                8 * Number.MIN_VALUE) + shared[0]!;
              nearest = k;
              s1 = shared[1]!;
              s2 = shared[2]!;
            }
          }
        }
      }
    } else {
      let nodeDist: number = checkRoot && root === 0
        ? rootDistance
        : loftBoxDistance(bounds, root, x, y, z);
      if (nodeDist <= ceiling && slabs !== undefined) {
        const s: number = 5 * root;
        if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0)
          nodeDist =
            refineLoftBoxDistance(slabs, s, bounds, root, x, y, z, nodeDist, ceiling);
      }
      if (nodeDist <= ceiling) {
        out[0] = best;
        out[1] = s1;
        out[2] = s2;
        return searchLoftSubtree(
          solid,
          root,
          x,
          y,
          z,
          limit2,
          reach,
          evaluatedHint,
          nearest,
          out,
          shared,
          stack,
          least,
          0,
          ceiling,
          winners,
          0,
          vertices,
        );
      }
    }
    out[0] = best;
    out[1] = s1;
    out[2] = s2;
    return nearest;
  } finally {
    // Never carry a quotient to another point, even across a failed read.
    if (winners.length) winners.length = 0;
    --nearestDepth;
  }
}

function acquireNearestFrame(depth: number): INearestScratch {
  let frame: INearestScratch | undefined = nearestFrames[depth];
  if (frame === undefined) {
    frame = {
      stack: new Int32Array(128),
      least: new Float64Array(128),
      shared: new Float64Array(3),
      winners: [],
    };
    nearestFrames[depth] = frame;
  }
  return frame;
}
