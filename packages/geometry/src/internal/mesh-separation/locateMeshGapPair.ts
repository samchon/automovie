import { closestPackedSegments } from "../segment-geometry/closestPackedSegments";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import type { IMeshGapTriangle } from "./IMeshGapTriangle";
import { pairGapScale } from "./pairGapScale";

/**
 * Find the witness places on two triangles at which `triangleDistance2` attains
 * its least value, preserving edge-pair then vertex-face tie order.
 */
export function locateMeshGapPair(
  first: IMeshGapTriangle,
  second: IMeshGapTriangle,
  scratch?: Float64Array,
): { first: number[]; second: number[] } {
  const a: Float64Array = first.corners;
  const b: Float64Array = second.corners;
  const scale: number = pairGapScale(first, second);
  let sa: Float64Array = a;
  let sb: Float64Array = b;
  if (scale < 1) {
    sa = new Float64Array(9);
    sb = new Float64Array(9);
    for (let k: number = 0; k < 9; ++k) {
      sa[k] = a[k]! * scale;
      sb[k] = b[k]! * scale;
    }
  }
  const shares: Float64Array = scratch ?? new Float64Array(3);
  let least: number = Infinity;
  let onFirst: number[] = [];
  let onSecond: number[] = [];
  for (let i: number = 0; i < 9; i += 3) {
    const j: number = i === 6 ? 0 : i + 3;
    for (let k: number = 0; k < 9; k += 3) {
      const l: number = k === 6 ? 0 : k + 3;
      const distance2: number = closestPackedSegments(sa, i, j, sb, k, l, shares);
      if (distance2 >= least) continue;
      least = distance2;
      onFirst = along(a, i, j, shares[0]!);
      onSecond = along(b, k, l, shares[1]!);
    }
  }
  for (let i: number = 0; i < 9; i += 3) {
    for (let side: number = 0; side < 2; ++side) {
      const scaledCorners: Float64Array = side === 0 ? sa : sb;
      const scaledOther: Float64Array = side === 0 ? sb : sa;
      const corners: Float64Array = side === 0 ? a : b;
      const other: Float64Array = side === 0 ? b : a;
      const distance2: number = closestPointOnTriangle(
        scaledCorners[i]!,
        scaledCorners[i + 1]!,
        scaledCorners[i + 2]!,
        scaledOther[0]!,
        scaledOther[1]!,
        scaledOther[2]!,
        scaledOther[3]!,
        scaledOther[4]!,
        scaledOther[5]!,
        scaledOther[6]!,
        scaledOther[7]!,
        scaledOther[8]!,
        shares,
      );
      if (distance2 >= least) continue;
      least = distance2;
      const corner: number[] = [corners[i]!, corners[i + 1]!, corners[i + 2]!];
      const s0: number = shares[0]!;
      const s1: number = shares[1]!;
      const s2: number = shares[2]!;
      const facing: number[] = [
        s0 * other[0]! + s1 * other[3]! + s2 * other[6]!,
        s0 * other[1]! + s1 * other[4]! + s2 * other[7]!,
        s0 * other[2]! + s1 * other[5]! + s2 * other[8]!,
      ];
      onFirst = side === 0 ? corner : facing;
      onSecond = side === 0 ? facing : corner;
    }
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
  return [
    corners[i]! + share * (corners[j]! - corners[i]!),
    corners[i + 1]! + share * (corners[j + 1]! - corners[i + 1]!),
    corners[i + 2]! + share * (corners[j + 2]! - corners[i + 2]!),
  ];
}
