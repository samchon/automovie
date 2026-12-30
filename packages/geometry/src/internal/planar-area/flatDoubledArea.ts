import { hypotBinary64 } from "../binary64/binary64Operations";
import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";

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
  if (!points.length) return 0;
  const firstX: number = points[0]![x];
  const firstY: number = points[0]![y];
  let reach: number = Math.max(Math.abs(firstX), Math.abs(firstY));
  let lastX: number = firstX;
  let lastY: number = firstY;
  let perimeter: number = 0;
  for (let i: number = 1; i < points.length; ++i) {
    const point = points[i]!;
    const px: number = point[x];
    const py: number = point[y];
    reach = Math.max(reach, Math.abs(px), Math.abs(py));
    perimeter += hypotBinary64(px - lastX, py - lastY);
    lastX = px;
    lastY = py;
  }
  perimeter += hypotBinary64(firstX - lastX, firstY - lastY);
  return 2 * nestedCoordinateRounding(reach) * perimeter;
}
