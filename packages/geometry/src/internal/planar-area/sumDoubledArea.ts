import { sumCrossProducts } from "./sumCrossProducts";

/** Sum consecutive cross products relative to the ring's first corner. */
export function sumDoubledArea<
  X extends string | number,
  Y extends string | number,
  Point extends Readonly<Record<X | Y, number>>,
>(points: readonly Point[], x: X, y: Y): number {
  if (points.length < 3) return 0;

  const origin: Point = points[0]!;
  const centered: number = sumCrossProducts(points, x, y, origin[x], origin[y]);
  if (centered !== Infinity) return centered;

  // A span across opposite extremes can overflow a translated coordinate
  // even when the original edge products are finite.
  return sumCrossProducts(points, x, y, 0, 0);
}
