import { closestPackedSegments } from "../segment-geometry/closestPackedSegments";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import type { IMeshGapBest } from "./IMeshGapBest";
import type { IMeshGapSurface } from "./IMeshGapSurface";
import type { IMeshGapTriangle } from "./IMeshGapTriangle";
import { visitMeshGap } from "./visitMeshGap";

/**
 * Find the nearest places of two prepared triangle surfaces in one metre frame.
 *
 * The distance is that of `measureMeshGap`, and so is what it says of surfaces
 * that cross. Several pairs of places may lie equally near; the walk's first is
 * returned.
 *
 * @returns The distance, and the place on each surface as x, y and z.
 */
export function locateMeshGap(
  first: IMeshGapSurface,
  second: IMeshGapSurface,
): { distance: number; first: number[]; second: number[] } {
  const best: IMeshGapBest = { distance2: Infinity };
  visitMeshGap(first.root, second.root, best);
  const places = locateTrianglePair(best.first!, best.second!);
  return { distance: Math.sqrt(best.distance2), ...places };
}

/** The places at which `triangleDistance2` attains its least. */
function locateTrianglePair(
  first: IMeshGapTriangle,
  second: IMeshGapTriangle,
): { first: number[]; second: number[] } {
  const a: Float64Array = first.corners;
  const b: Float64Array = second.corners;
  const shares: Float64Array = new Float64Array(3);
  let least: number = Infinity;
  let onFirst: number[] = [];
  let onSecond: number[] = [];
  for (let i: number = 0; i < 9; i += 3)
    for (let k: number = 0; k < 9; k += 3) {
      const j: number = (i + 3) % 9;
      const l: number = (k + 3) % 9;
      const distance2: number = closestPackedSegments(a, i, j, b, k, l, shares);
      if (distance2 >= least) continue;
      least = distance2;
      onFirst = along(a, i, j, shares[0]!);
      onSecond = along(b, k, l, shares[1]!);
    }
  for (let i: number = 0; i < 9; i += 3)
    for (const [corners, other] of [[a, b], [b, a]] as const) {
      const distance2: number = closestPointOnTriangle(
        corners[i]!,
        corners[i + 1]!,
        corners[i + 2]!,
        other[0]!,
        other[1]!,
        other[2]!,
        other[3]!,
        other[4]!,
        other[5]!,
        other[6]!,
        other[7]!,
        other[8]!,
        shares,
      );
      if (distance2 >= least) continue;
      least = distance2;
      const corner: number[] = Array.from(corners.subarray(i, i + 3));
      const facing: number[] = [0, 1, 2].map(
        (axis: number): number =>
          shares[0]! * other[axis]! +
          shares[1]! * other[3 + axis]! +
          shares[2]! * other[6 + axis]!,
      );
      onFirst = corners === a ? corner : facing;
      onSecond = corners === a ? facing : corner;
    }
  return { first: onFirst, second: onSecond };
}

/** The place at one share of the way from corner `i` to corner `j`. */
function along(
  corners: Float64Array,
  i: number,
  j: number,
  share: number,
): number[] {
  return [0, 1, 2].map(
    (axis: number): number =>
      corners[i + axis]! + share * (corners[j + axis]! - corners[i + axis]!),
  );
}
