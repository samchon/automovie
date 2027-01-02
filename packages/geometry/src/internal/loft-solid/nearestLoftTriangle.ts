import type { ILoftComposition } from "./ILoftComposition";
import { createNearestScratch } from "./createNearestScratch";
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
  scratch?: ReturnType<typeof createNearestScratch>,
  previousHint: number = -1,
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
  const { stack, least, shared, winners } = scratch ?? createNearestScratch();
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
    let evaluatedHint: number = hint !== undefined && hint >= 0 ? hint : -1;
    // A previous fold can point straight to the opposite wall. Keep its
    // projection and shares together when it improves on the incident face.
    let projected: number | undefined;
    if (previousHint >= 0 && previousHint !== evaluatedHint && triangleCoeffs !== undefined) {
      const previous: number = projectLoftTriangle(
        solid, triangleCoeffs, previousHint, x, y, z, limit2, ceiling, shared,
      );
      if (previous < limit * limit) {
        projected = previous;
        evaluatedHint = previousHint;
      }
    }
    if (evaluatedHint >= 0) {
      const d: number = projected ?? (triangleCoeffs !== undefined
        ? projectLoftTriangle(solid, triangleCoeffs, evaluatedHint, x, y, z, limit2, ceiling, shared)
        : measureLoftTriangle(solid, evaluatedHint, x, y, z, shared, limit2));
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
          const ux: number = slabs[s]!;
          const uy: number = slabs[s + 1]!;
          const uz: number = slabs[s + 2]!;
          if (ux !== 0 || uy !== 0 || uz !== 0) {
            const qx: number = ux * x;
            const qy: number = uy * y;
            const qz: number = uz * z;
            const dot: number = qx + qy + qz;
            const lo: number = slabs[s + 3]!;
            const raw: number = dot < lo ? lo - dot : dot - slabs[s + 4]!;
            if (raw > 0 && raw * raw > leafDist) {
              const gap: number =
                raw -
                (8 * Number.EPSILON *
                  ((qx < 0 ? -qx : qx) + (qy < 0 ? -qy : qy) + (qz < 0 ? -qz : qz) + raw) +
                  8 * Number.MIN_VALUE);
              if (gap > 0) {
                const square: number = gap * gap;
                if (square < Infinity) {
                  if (square * (1 - 4 * Number.EPSILON) > ceiling) continue;
                  const shift: number = dot < lo ? -gap : gap;
                  const k6: number = 6 * leaf;
                  const sx: number = shift * ux;
                  const sy: number = shift * uy;
                  const sz: number = shift * uz;
                  const ax: number = bounds[k6]! - x + sx;
                  const bx: number = x - bounds[k6 + 3]! - sx;
                  const rdx: number = ax > 0 ? (bx > ax ? bx : ax) : (bx > 0 ? bx : 0);
                  const ay: number = bounds[k6 + 1]! - y + sy;
                  const by: number = y - bounds[k6 + 4]! - sy;
                  const rdy: number = ay > 0 ? (by > ay ? by : ay) : (by > 0 ? by : 0);
                  const az: number = bounds[k6 + 2]! - z + sz;
                  const bz: number = z - bounds[k6 + 5]! - sz;
                  const rdz: number = az > 0 ? (bz > az ? bz : az) : (bz > 0 ? bz : 0);
                  const lower: number = (square + rdx * rdx + rdy * rdy + rdz * rdz) *
                    (1 - 64 * Number.EPSILON) - 16 * Number.MIN_VALUE;
                  if (lower > leafDist && lower < Infinity) leafDist = lower;
                  if (leafDist > ceiling) continue;
                }
              }
            }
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
            if (d < Infinity) {
              let take: boolean;
              if (best === Infinity || reach <= 0) {
                take = d < best;
              } else {
                const err: number =
                  shared[0]! + (8 * Number.EPSILON * d + 8 * Number.MIN_VALUE);
                if (d + err < best - (ceiling - best)) {
                  if (winners[0] !== undefined) winners[0] = undefined;
                  take = true;
                } else if (d - err > ceiling) {
                  take = false;
                } else {
                  take = compareLoftWitness(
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
                  );
                }
              }
              if (take) {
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
              d < Infinity &&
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
  }
}
