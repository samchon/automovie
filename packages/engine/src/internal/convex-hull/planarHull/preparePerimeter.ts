import { prepareVertices } from "./prepareVertices";
import { prepareBoundaryLength } from "./prepareBoundaryLength";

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
