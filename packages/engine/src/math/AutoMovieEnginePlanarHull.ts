import { prepareSortedPlanarHull } from "./internal/prepareSortedPlanarHull";

/** Deterministic convex envelopes over two coordinate fields of point data. */
export namespace AutoMovieEnginePlanarHull {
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

  /**
   * Prepare the closed perimeter of the projected convex envelope in the input
   * unit. A segment contributes twice its length.
   *
   * @param x First planar coordinate key.
   * @param y Second planar coordinate key.
   * @returns A reader of the hull perimeter of unordered points in the same
   *   frame and unit, zero for an empty or single-point input.
   */
  export function preparePerimeter<
    X extends string | number,
    Y extends string | number,
  >(x: X, y: Y): (points: readonly Readonly<Record<X | Y, number>>[]) => number {
    const vertices: <Point extends Readonly<Record<X | Y, number>>>(
      points: readonly Point[],
    ) => Point[] = prepareVertices(x, y);
    const length: (
      points: readonly Readonly<Record<X | Y, number>>[],
    ) => number = prepareBoundaryLength(x, y);
    return (points: readonly Readonly<Record<X | Y, number>>[]): number =>
      length(vertices(points));
  }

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
      for (let index: number = 0; index < points.length; ++index) {
        const a: Readonly<Record<X | Y, number>> = points[index]!;
        const b: Readonly<Record<X | Y, number>> =
          points[(index + 1) % points.length]!;
        sum += Math.hypot(b[x] - a[x], b[y] - a[y]);
      }
      return sum;
    };
  }
}
