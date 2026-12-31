import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { scaleByPowerOfTwo } from "../binary64/scaleByPowerOfTwo";
import { isOrdinaryCrossingExtent } from "./isOrdinaryCrossingExtent";
import { planarTrianglesOverlapScalars } from "./planarTrianglesOverlapScalars";
import { triangleHoldsPlane } from "./triangleHoldsPlane";

/**
 * True when two triangles lie in one plane and their areas overlap.
 *
 * Coplanarity alone is not a crossing: two triangles can share a plane and sit
 * apart. Overlap means that their interiors meet, so an exact copy overlaps,
 * while a shared corner or edge is touching. A triangle without area overlaps
 * nothing.
 *
 * Two triangles share a plane when each plane holds the other triangle within
 * the rounding of its coordinates. Both are asked, because the plane of a thin
 * triangle is uncertain about its long side. Triangles that share a point after
 * such an error have boxes at most twice the rounding apart on every axis.
 *
 * A pair whose volumes could underflow or overflow is compared at a size near
 * one instead, scaled by a power of two.
 *
 * @param rounding Largest error of one coordinate in metres, from
 *   `placedCoordinateRounding`.
 */
export function coplanarTrianglesOverlap(
  first: number[][],
  second: number[][],
  rounding: number,
): boolean {
  const f0: number[] = first[0]!;
  const f1: number[] = first[1]!;
  const f2: number[] = first[2]!;
  const s0: number[] = second[0]!;
  const s1: number[] = second[1]!;
  const s2: number[] = second[2]!;
  const pad: number = 2 * rounding;
  let extent: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    const a: number = f0[axis]!;
    const b: number = f1[axis]!;
    const c: number = f2[axis]!;
    const p: number = s0[axis]!;
    const q: number = s1[axis]!;
    const r: number = s2[axis]!;
    const min1: number = a < b ? (a < c ? a : c) : b < c ? b : c;
    const max1: number = a > b ? (a > c ? a : c) : b > c ? b : c;
    const min2: number = p < q ? (p < r ? p : r) : q < r ? q : r;
    const max2: number = p > q ? (p > r ? p : r) : q > r ? q : r;
    if (min1 - max2 > pad || min2 - max1 > pad) return false;
    extent = Math.max(extent, (max1 > max2 ? max1 : max2) - (min1 < min2 ? min1 : min2));
  }
  if (extent > 0 && !isOrdinaryCrossingExtent(extent)) {
    // The difference of two opposite coordinates can overflow. The largest
    // reduction then brings every coordinate to two or less.
    const shift: number = extent === Infinity
      ? -1023
      : -decomposeFiniteBinary64(extent).exponent - 52;
    const resize = (corners: number[][]): number[][] =>
      corners.map((corner: number[]): number[] =>
        corner.map((value: number): number => scaleByPowerOfTwo(value, shift)),
      );
    return coplanarTrianglesOverlap(
      resize(first), resize(second), scaleByPowerOfTwo(rounding, shift),
    );
  }
  if (
    !triangleHoldsPlane(first, second, rounding) ||
    !triangleHoldsPlane(second, first, rounding)
  )
    return false;
  const ux: number = f1[0]! - f0[0]!;
  const uy: number = f1[1]! - f0[1]!;
  const uz: number = f1[2]! - f0[2]!;
  const vx: number = f2[0]! - f0[0]!;
  const vy: number = f2[1]! - f0[1]!;
  const vz: number = f2[2]! - f0[2]!;
  const ax: number = Math.abs(uy * vz - uz * vy);
  const ay: number = Math.abs(uz * vx - ux * vz);
  const az: number = Math.abs(ux * vy - uy * vx);
  const uAxis: number = ax >= ay && ax >= az ? 1 : 0;
  const vAxis: number = ax >= ay && ax >= az ? 2 : ay >= az ? 2 : 1;
  return planarTrianglesOverlapScalars(
    f0[uAxis]!,
    f0[vAxis]!,
    f1[uAxis]!,
    f1[vAxis]!,
    f2[uAxis]!,
    f2[vAxis]!,
    s0[uAxis]!,
    s0[vAxis]!,
    s1[uAxis]!,
    s1[vAxis]!,
    s2[uAxis]!,
    s2[vAxis]!,
  );
}
