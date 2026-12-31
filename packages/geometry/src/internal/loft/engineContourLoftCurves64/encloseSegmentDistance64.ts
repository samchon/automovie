import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";

/** Least normal magnitude, below which a segment has no accurate direction. */
const LEAST_NORMAL: number = powerOfTwo(-1022);

/**
 * Enclose the distance of a point from a finite segment.
 *
 * All lengths are taken from the start of the segment, so the rounding follows the size
 * of the figure and not its place. The lower bound can be negative. The upper bound is
 * `Infinity` where a length exceeds binary64.
 *
 * @param span Length of the segment, which several points of one segment share.
 */
export function encloseSegmentDistance64(
  point: AutoMovieVector3Tuple,
  start: AutoMovieVector3Tuple,
  end: AutoMovieVector3Tuple,
  span: number,
): readonly [low: number, high: number] {
  const ox: number = point[0] - start[0];
  const oy: number = point[1] - start[1];
  const oz: number = point[2] - start[2];
  const reach: number = hypotBinary64(ox, oy, oz);
  if (span === Infinity || reach === Infinity) return [0, Infinity];
  // Differences, direction, cross product, two lengths and a wrong side of an end
  // leave fewer than 40 roundings. Underflow adds a few of the least magnitude.
  const rounding: number =
    roundingBound(64, reach, span) + 32 * Number.MIN_VALUE;
  // Every point of a segment this short is within the span of its start.
  if (span <= LEAST_NORMAL) return [reach - span - rounding, reach + rounding];
  const x: number = end[0] - start[0];
  const y: number = end[1] - start[1];
  const z: number = end[2] - start[2];
  const ux: number = x / span;
  const uy: number = y / span;
  const uz: number = z / span;
  const along: number = ox * ux + oy * uy + oz * uz;
  const distance: number =
    along <= 0
      ? reach
      : along >= span
        ? hypotBinary64(ox - x, oy - y, oz - z)
        : hypotBinary64(oy * uz - oz * uy, oz * ux - ox * uz, ox * uy - oy * ux);
  // Points near the largest magnitude can overflow the last difference.
  if (distance === Infinity) return [0, Infinity];
  return [distance - rounding, distance + rounding];
}
