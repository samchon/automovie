import {
  prepareBoundaryLength as prepareBoundaryLengthPlanarHull,
  preparePerimeter as preparePerimeterPlanarHull,
  prepareVertices as prepareVerticesPlanarHull,
} from "../../internal/convex-hull/planarHull";

/** Deterministic convex envelopes over two coordinate fields of point data. */
export namespace AutoMovieGeometryPlanarHull {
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
    return prepareVerticesPlanarHull<X, Y>(x, y);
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
    return preparePerimeterPlanarHull<X, Y>(x, y);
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
    return prepareBoundaryLengthPlanarHull<X, Y>(x, y);
  }
}
