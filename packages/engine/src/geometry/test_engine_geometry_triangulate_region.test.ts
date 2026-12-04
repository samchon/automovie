import { AutoMovieEnginePlanarRegion } from "@automovie/engine";
import type {
  IAutoMovieProfilePoint,
  IAutoMovieRegionTriangulation,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { throwsError } from "../../../../test/src/features/internal/throwsError";

/**
 * `AutoMovieEnginePlanarRegion.triangulate({ outer, holes }, label)` lays a
 * planar region out canonically and ear-clips it, naming the region `label` in
 * diagnostics.
 *
 * Scenarios:
 *
 * 1. A clockwise unit square: points reversed to (1,0), (1,1), (0,1), (0,0),
 *    source indices [3, 2, 1, 0], area 1, triangles [3, 0, 1, 1, 2, 3].
 * 2. A two-point ring labelled "wall" is refused as "wall outer ring needs at
 *    least three points".
 * 3. A 2 m square whose bottom edge holds the point (1, 0) gives 3 triangles, none
 *    of zero area (no ear is cut at the straight corner), total area 4; with a
 *    1 m square hole in a 4 m square, every triangle winds counter-clockwise
 *    and they cover 16 - 1 = 15 m².
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names canonical winding and indices, area and deterministic ears, a straight corner, a hole, and named short-ring refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Triangulates an explicit clockwise square, a ring with a straight corner, a holed square and a malformed wall ring, and examines full emitted indices, oriented triangle areas or diagnostic text.
 * @evidence contracts/development/testing.md#independent-expectations The square reverses to the stated counterclockwise order without changing area 1. A straight corner cannot form a positive-area ear. An outer area 16 minus a hole's 1 leaves 15. A two-corner ring has no polygon interior and must be refused.
 */
export function test_engine_geometry_triangulate_region(): void {
  function ring(...xy: number[]): IAutoMovieProfilePoint[] {
    return Array.from({ length: xy.length / 2 }, (_: unknown, i: number) => ({
      x: xy[2 * i]!,
      y: xy[2 * i + 1]!,
    }));
  }

  // 1.
  TestValidator.equals(
    "square",
    AutoMovieEnginePlanarRegion.triangulate(
      { outer: ring(0, 0, 0, 1, 1, 1, 1, 0) },
      "square",
    ),
    {
      points: ring(1, 0, 1, 1, 0, 1, 0, 0),
      sourceIndices: [3, 2, 1, 0],
      rings: [{ start: 0, count: 4 }],
      area: 1,
      triangles: [3, 0, 1, 1, 2, 3],
    },
  );

  // 2.
  TestValidator.predicate(
    "label",
    throwsError(
      (): unknown =>
        AutoMovieEnginePlanarRegion.triangulate(
          { outer: ring(0, 0, 1, 0) },
          "wall",
        ),
      "wall outer ring needs at least three points",
    ),
  );

  // 3.
  function areas(
    points: readonly IAutoMovieProfilePoint[],
    triangles: readonly number[],
  ): number[] {
    return Array.from(
      { length: triangles.length / 3 },
      (_: unknown, t: number): number => {
        const [a, b, c] = [
          points[triangles[3 * t]!]!,
          points[triangles[3 * t + 1]!]!,
          points[triangles[3 * t + 2]!]!,
        ];
        return ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;
      },
    );
  }
  const straight: IAutoMovieRegionTriangulation =
    AutoMovieEnginePlanarRegion.triangulate({
      outer: ring(1, 0, 2, 0, 2, 2, 0, 2, 0, 0),
    });
  const fan: number[] = areas(straight.points, straight.triangles);
  TestValidator.predicate(
    "a straight corner cuts no zero-area ear",
    fan.length === 3 &&
      fan.every((a: number): boolean => a > 0) &&
      Math.abs(fan.reduce((s: number, a: number): number => s + a, 0) - 4) <=
        1e-12,
  );
  const holed: IAutoMovieRegionTriangulation =
    AutoMovieEnginePlanarRegion.triangulate({
      outer: ring(0, 0, 4, 0, 4, 4, 0, 4),
      holes: [ring(1, 1, 1, 2, 2, 2, 2, 1)],
    });
  const pieces: number[] = areas(holed.points, holed.triangles);
  TestValidator.predicate(
    "a holed square's triangles wind counter-clockwise and cover its area",
    pieces.every((a: number): boolean => a > 0) &&
      Math.abs(
        pieces.reduce((s: number, a: number): number => s + a, 0) - 15,
      ) <= 1e-12,
  );
}
