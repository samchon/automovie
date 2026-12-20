/**
 * Measure a closed ring's area centroid with twice its signed area.
 *
 * Returns `[x, y, doubled]`. A ring whose doubled area is not above `flat`
 * gives the mean of its corners, so one or two corners do too; none gives NaN.
 * Either winding is accepted.
 */
export function planarCentroid<
  X extends string | number,
  Y extends string | number,
  Point extends Readonly<Record<X | Y, number>>,
>(
  points: readonly Point[],
  x: X,
  y: Y,
  flat: number,
): [x: number, y: number, doubled: number] {
  let doubled: number = 0;
  let momentX: number = 0;
  let momentY: number = 0;
  for (let index: number = 0; index < points.length; ++index) {
    const from: Point = points[index]!;
    const to: Point = points[index + 1 < points.length ? index + 1 : 0]!;
    const cross: number = from[x] * to[y] - to[x] * from[y];
    doubled += cross;
    momentX += (from[x] + to[x]) * cross;
    momentY += (from[y] + to[y]) * cross;
  }
  // Adding zero gives a clockwise ring centred on an axis 0 and not -0.
  if (Math.abs(doubled) > flat)
    return [momentX / (3 * doubled) + 0, momentY / (3 * doubled) + 0, doubled];
  let sumX: number = 0;
  let sumY: number = 0;
  for (const point of points) {
    sumX += point[x];
    sumY += point[y];
  }
  return [sumX / points.length, sumY / points.length, doubled];
}
