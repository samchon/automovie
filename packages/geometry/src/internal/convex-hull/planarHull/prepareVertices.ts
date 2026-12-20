import { prepareSortedPlanarHull } from "../prepareSortedPlanarHull";

/**
 * Prepare the walk of the counter-clockwise boundary of projected points.
 * Sorting uses
 * the first coordinate then the second. Straight runs retain their endpoints
 * and the chosen records keep all of their original fields and identities.
 * Coordinates must be finite. Callers admit duplicates and choose
 * tolerances.
 *
 * @param x First planar coordinate key.
 * @param y Second planar coordinate key.
 * @returns A reader of the ordered boundary of points of one coordinate frame
 *   and unit, with no closing copy of the first vertex.
 */
export function prepareVertices<
  X extends string | number,
  Y extends string | number,
>(
  x: X,
  y: Y,
): <Point extends Readonly<Record<X | Y, number>>>(
  points: readonly Point[],
) => Point[] {
  const walk: <Point extends Readonly<Record<X | Y, number>>>(
    sorted: readonly Point[],
  ) => Point[] = prepareSortedPlanarHull(x, y);
  return <Point extends Readonly<Record<X | Y, number>>>(
    points: readonly Point[],
  ): Point[] => {
    if (points.length < 2) return [...points];
    const sorted: Point[] = [...points].sort(
      (a: Point, b: Point): number => a[x] - b[x] || a[y] - b[y],
    );
    return walk(sorted);
  };
}
