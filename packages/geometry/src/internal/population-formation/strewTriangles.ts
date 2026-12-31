import type { IAutoMovieVector3 } from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import * as V from "../vectors/vector3";
import { scatterTriangleArea } from "./scatterTriangleArea";

/**
 * Prepare a reader that turns draws in `[0, 1)` into a point, evenly over the
 * area of triangles.
 *
 * Within a triangle it folds the square by the root of one draw: Turk 1990,
 * "Generating random points in triangles", Graphics Gems.
 *
 * @returns Null where the triangles have no area.
 */
export function strewTriangles(
  points: readonly IAutoMovieVector3[],
  triangles: readonly number[],
): ((draw: (salt: number) => number) => IAutoMovieVector3) | null {
  const ends: number[] = [];
  let powers: number[] | undefined;
  const corners: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3][] = [];
  let largestArea: number = 0;
  for (let i: number = 0; i + 2 < triangles.length; i += 3) {
    const a: IAutoMovieVector3 = points[triangles[i]!]!;
    const b: IAutoMovieVector3 = points[triangles[i + 1]!]!;
    const c: IAutoMovieVector3 = points[triangles[i + 2]!]!;
    const own = scatterTriangleArea(a, b, c);
    if (own === 0) continue;
    if (typeof own === "number") {
      ends.push(own);
      largestArea = Math.max(largestArea, own);
    } else {
      (powers ??= [])[ends.length] = own.exponent;
      ends.push(own.magnitude);
    }
    corners.push([a, b, c]);
  }
  if (corners.length === 0) return null;
  // A common power of two preserves the distribution when an individual
  // area, the sum or the smallest positive seeded ticket is out of range.
  if (powers !== undefined || largestArea >= Number.MAX_VALUE / ends.length ||
      largestArea < MINIMUM_NORMAL_BINARY64 * 4_294_967_296) {
    const weights = ends.map((magnitude, index) => {
      const { significand, exponent } = decomposeFiniteBinary64(magnitude);
      return { significand, exponent: exponent + (powers?.[index] ?? 0) };
    });
    let largest: number = -Infinity;
    for (const weight of weights) largest = Math.max(largest, weight.exponent);
    for (let i: number = 0; i < ends.length; ++i)
      ends[i] = roundDyadicQuotient(weights[i]!, { significand: 1n, exponent: largest });
  }
  let area: number = 0;
  for (let i: number = 0; i < ends.length; ++i) {
    area += ends[i]!;
    ends[i] = area;
  }
  return (draw): IAutoMovieVector3 => {
    const wanted: number = draw(0x74726961) * area;
    let low: number = 0;
    let high: number = wanted === 0 ? 0 : ends.length - 1;
    while (low < high) {
      const middle: number = Math.floor((low + high) / 2);
      if (wanted < ends[middle]!) high = middle;
      else low = middle + 1;
    }
    const [a, b, c] = corners[low]!;
    const root: number = Math.sqrt(draw(0x74726975));
    const share: number = draw(0x74726976);
    return V.add(
      V.scale(a, 1 - root),
      V.add(V.scale(b, root * (1 - share)), V.scale(c, root * share)),
    );
  };
}
