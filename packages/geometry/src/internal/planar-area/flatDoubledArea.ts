import { planarRounding } from "./planarRounding";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Twice the area that rounding can give a ring without area, in square units.
 *
 * A corner that moves by the rounding of its coordinates sweeps at most that
 * distance along each of its two edges, so the area changes by at most the
 * distance times the perimeter.
 */
export function flatDoubledArea<
  X extends string | number,
  Y extends string | number,
>(
  points: readonly Readonly<Record<X | Y, number>>[],
  x: X,
  y: Y,
): number {
  let perimeter: number = 0;
  for (let index: number = 0; index < points.length; ++index) {
    const from: Readonly<Record<X | Y, number>> = points[index]!;
    const to: Readonly<Record<X | Y, number>> =
      points[index + 1 < points.length ? index + 1 : 0]!;
    perimeter += hypotBinary64(to[x] - from[x], to[y] - from[y]);
  }
  return 2 * planarRounding(points, x, y) * perimeter;
}
