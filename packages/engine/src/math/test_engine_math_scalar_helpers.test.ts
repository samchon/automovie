import { AutoMovieEngineMath } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * The scalar helpers that other engine code shares.
 *
 * Scenarios:
 *
 * 1. `shortestDegrees` wraps 190 to -170, -190 to 170, 540 to 180 and keeps a
 *    half turn of either sign at 180.
 * 2. `clamp` bounds 5 and -5 to [-1, 2] and keeps 0.5; NaN stays NaN.
 * 3. `orient2d` of (0, 0), (2, 0), (0, 3) is 6, its reverse -6 and three
 *    collinear points 0.
 * 4. `fitsBinary64Product` holds for 1e154 squared and for infinity by zero,
 *    and fails for 1e155 squared.
 * 5. `periodicWidth` of knots 0, 1, 3 on a period of 4 is 1, 2, 1.
 */
export function test_engine_math_scalar_helpers(): void {
  TestValidator.equals(
    "angles wrap to (-180, 180]",
    [190, -190, 540, 180, -180, 10].map(AutoMovieEngineMath.shortestDegrees),
    [-170, 170, 180, 180, 180, 10],
  );
  TestValidator.equals(
    "a scalar is bounded",
    [5, -5, 0.5].map((value: number): number =>
      AutoMovieEngineMath.clamp(value, -1, 2),
    ),
    [2, -1, 0.5],
  );
  TestValidator.predicate(
    "NaN stays NaN",
    Number.isNaN(AutoMovieEngineMath.clamp(NaN, 0, 1)),
  );
  TestValidator.equals(
    "the orientation is twice the signed area",
    [
      AutoMovieEngineMath.orient2d([0, 0], [2, 0], [0, 3]),
      AutoMovieEngineMath.orient2d([0, 0], [0, 3], [2, 0]),
      AutoMovieEngineMath.orient2d([0, 0], [1, 1], [3, 3]),
    ],
    [6, -6, 0],
  );
  TestValidator.equals(
    "a product is admitted before it is formed",
    [
      AutoMovieEngineMath.fitsBinary64Product(1e154, 1e154),
      AutoMovieEngineMath.fitsBinary64Product(Infinity, 0),
      AutoMovieEngineMath.fitsBinary64Product(1e155, 1e155),
    ],
    [true, true, false],
  );
  TestValidator.equals(
    "the last segment wraps to the next period",
    [0, 1, 2].map((k: number): number =>
      AutoMovieEngineMath.periodicWidth([0, 1, 3], 3, 4, k),
    ),
    [1, 2, 1],
  );
}
