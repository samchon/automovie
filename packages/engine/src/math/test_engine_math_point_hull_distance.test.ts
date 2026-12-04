import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/features/internal/predicates";

/**
 * `preparePointHullDistance` gives the distance to a convex hull on the XZ
 * plane, zero inside.
 *
 * Hull: the unit square with corners (0,0), (1,0), (1,1), (0,1) in (x, z).
 *
 * Scenarios:
 *
 * 1. A point inside is 0; a point (2, 0.5) beside an edge is 1; a point (4, 5)
 *    past the corner (1, 1) is 5.
 * 2. An empty hull is Infinity; a one-vertex hull gives the vertex distance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers XZ distance inside a square, beyond its edge and corner, and on empty or single-vertex hulls.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a reader for the unit square and two readers for the degenerate hulls, then passes only test points to each reader.
 * @evidence contracts/development/testing.md#independent-expectations Inside has zero distance. The perpendicular edge gap is one and the corner displacement (3, 4) has length five. The empty hull gives infinity and a single vertex reduces to point distance.
 */
export function test_engine_math_point_hull_distance(): void {
  function p(x: number, z: number): IAutoMovieVector3 {
    return { x, y: 0, z };
  }
  const square: IAutoMovieVector3[] = [p(0, 0), p(1, 0), p(1, 1), p(0, 1)];
  const squareDistance: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMath.preparePointHullDistance(square);
  const emptyDistance: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMath.preparePointHullDistance([]);
  const vertexDistance: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMath.preparePointHullDistance([p(0, 0)]);
  TestValidator.equals("inside", squareDistance(p(0.5, 0.5)), 0);
  TestValidator.predicate("edge", nclose(squareDistance(p(2, 0.5)), 1, 1e-12));
  TestValidator.predicate("corner", nclose(squareDistance(p(4, 5)), 5, 1e-12));
  TestValidator.equals("empty", emptyDistance(p(0, 0)), Infinity);
  TestValidator.predicate("vertex", nclose(vertexDistance(p(3, 4)), 5, 1e-12));
}
