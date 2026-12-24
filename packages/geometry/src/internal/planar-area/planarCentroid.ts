import { flatDoubledArea } from "./flatDoubledArea";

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
): [x: number, y: number, doubled: number] {
  let doubled: number = 0;
  const originX: number = points.length === 0 ? 0 : points[0]![x];
  const originY: number = points.length === 0 ? 0 : points[0]![y];
  let momentX: number = 0;
  let momentY: number = 0;
  for (let index: number = 0; index < points.length; ++index) {
    const from: Point = points[index]!;
    const to: Point = points[index + 1 < points.length ? index + 1 : 0]!;
    const fromX: number = from[x] - originX;
    const fromY: number = from[y] - originY;
    const toX: number = to[x] - originX;
    const toY: number = to[y] - originY;
    const cross: number = fromX * toY - toX * fromY;
    doubled += cross;
    momentX += (fromX + toX) * cross;
    momentY += (fromY + toY) * cross;
  }
  // Adding zero gives a clockwise ring centred on an axis 0 and not -0.
  if (Math.abs(doubled) > flatDoubledArea(points, x, y))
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
  return [sumX / points.length, sumY / points.length, doubled];
}
