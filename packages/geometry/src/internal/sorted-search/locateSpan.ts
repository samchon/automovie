import { searchSorted } from "./searchSorted";

/**
 * Locate the span of increasing knots that reads a value.
 *
 * An interior knot opens the span on its right. A value below the first knot
 * reads the first span and one past the last reads the last. Every knot but
 * the last opens a span by default; a closed table passes its knot count, so
 * the last knot opens the closing span.
 */
export function locateSpan(
  knots: ArrayLike<number>,
  value: number,
  spans: number = knots.length - 1,
): number {
  return Math.max(0, searchSorted(knots, value, "right", spans) - 1);
}
