import { hypotBinary64 } from "../binary64/binary64Operations";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";
import { exactPlanarCentroid } from "./exactPlanarCentroid";

// Leave headroom for cubic moments summed over at most 2^32 corners.
const LARGE: number = powerOfTwo(320);
const SMALL: number = powerOfTwo(-300);

/**
 * Measure a closed ring's area centroid with twice its signed area.
 *
 * Returns `[x, y, doubled]`. A ring with no more area than rounding gives a
 * line gives the mean of its corners, so one or two corners do too; none gives
 * NaN. Either winding is accepted. The moments are taken about the first corner,
 * so a small ring far from the origin keeps its digits.
 */
export function planarCentroid<
  X extends string | number,
  Y extends string | number,
  Point extends Readonly<Record<X | Y, number>>,
>(
  points: readonly Point[],
  x: X,
  y: Y,
  observe?: { readonly onExactFallback?: () => void },
): [x: number, y: number, doubled: number] {
  const n: number = points.length;
  if (!n) return [NaN, NaN, 0];
  const originX: number = points[0]![x];
  const originY: number = points[0]![y];
  let reach: number = Math.max(Math.abs(originX), Math.abs(originY));
  let perimeter: number = 0;
  let doubled: number = 0;
  let magnitude: number = 0;
  let momentX: number = 0;
  let momentY: number = 0;
  let lastX: number = originX;
  let lastY: number = originY;
  let fromX: number = 0;
  let fromY: number = 0;
  for (let i: number = 1; i < n; ++i) {
    const point: Point = points[i]!;
    const px: number = point[x];
    const py: number = point[y];
    reach = Math.max(reach, Math.abs(px), Math.abs(py));
    if (reach > LARGE) {
      observe?.onExactFallback?.();
      return exactPlanarCentroid(points, x, y);
    }
    perimeter += hypotBinary64(px - lastX, py - lastY);
    const toX: number = px - originX;
    const toY: number = py - originY;
    const forward: number = fromX * toY;
    const backward: number = fromY * toX;
    const cross: number = forward - backward;
    doubled += cross;
    magnitude += Math.abs(forward) + Math.abs(backward);
    momentX += (fromX + toX) * cross;
    momentY += (fromY + toY) * cross;
    lastX = px;
    lastY = py;
    fromX = toX;
    fromY = toY;
  }
  // The closing edge contributes to the perimeter alone in this frame.
  perimeter += hypotBinary64(fromX, fromY);
  const flat: number = 2 * nestedCoordinateRounding(reach) * perimeter;
  // Include both sides of the comparison. Each edge has two rounded
  // differences, a norm within three ulps and at most n additions. The
  // area terms have two differences, one product and at most n sums.
  const error = (n + 12) * Number.EPSILON * (magnitude + flat) + n * 16 * Number.MIN_VALUE;
  if ((reach > 0 && reach < SMALL) ||
      (magnitude > 0 && Math.abs(Math.abs(doubled) - flat) <= error)) {
    observe?.onExactFallback?.();
    return exactPlanarCentroid(points, x, y);
  }
  if (Math.abs(doubled) > flat)
    return [
      originX + momentX / (3 * doubled) + 0,
      originY + momentY / (3 * doubled) + 0,
      doubled,
    ];
  let sumX: number = 0;
  let sumY: number = 0;
  for (const point of points) {
    sumX += point[x];
    sumY += point[y];
  }
  return [sumX / n, sumY / n, doubled];
}
