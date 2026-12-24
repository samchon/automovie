import type { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";

/**
 * What two ranges of one value have in common.
 *
 * Both hold it, so they meet. Where the rounding of their ends puts them a last bit
 * apart, the gap between them is the answer.
 */
export function commonRange(a: Range, b: Range): Range {
  const least: number = Math.max(a[0], b[0]);
  const most: number = Math.min(a[1], b[1]);
  return least <= most ? [least, most] : [most, least];
}

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;
