import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";

/**
 * Prepare the length of a previously selected boundary in its given traversal
 * order. The last vertex joins the first. An empty outline or a single point has zero
 * length.
 *
 * @param x First planar coordinate key.
 * @param y Second planar coordinate key.
 * @returns A reader of the closed boundary length of ordered finite vertices,
 *   in their common coordinate unit.
 */
export function prepareBoundaryLength<
  X extends string | number,
  Y extends string | number,
>(x: X, y: Y): (points: readonly Readonly<Record<X | Y, number>>[]) => number {
  return (points: readonly Readonly<Record<X | Y, number>>[]): number => {
    if (points.length < 2) return 0;
    let sum: number = 0;
    let residual: number = 0;
    for (let index: number = 0; index < points.length; ++index) {
      const a: Readonly<Record<X | Y, number>> = points[index]!;
      const b: Readonly<Record<X | Y, number>> =
        points[(index + 1) % points.length]!;
      const edge = hypotBinary64(b[x] - a[x], b[y] - a[y]);
      const next = sum + edge;
      // An overflowing difference or sum already exceeds the representable perimeter.
      if (next === Infinity) return Infinity;
      residual += sum >= edge ? sum - next + edge : edge - next + sum;
      sum = next;
    }
    return sum + residual;
  };
}
