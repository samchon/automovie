import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * The prepared rejection predicate preserves the strict metre boundary.
 *
 * Scenarios:
 * 1. Parallel axes before, at, and after the limit agree with the metre norm.
 * 2. Combined coordinate offsets and subnormal or overflowing squares keep
 *    the original comparison.
 * 3. Nonpositive and unlimited radii preserve the strict comparison.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the strict comparison, adjacent distance boundaries, and extreme radius cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the prepared predicate directly on typed parallel and coincident segment endpoints.
 * @evidence contracts/development/testing.md#independent-expectations The separate public metre distance supplies the strict comparison at each offset, and coincident segments have zero distance.
 */
export function test_engine_math_segment_segment_distance_below(): void {
  const start: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const end: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  for (const radius of [0.1, 1, 2 ** -530, 2 ** 520]) {
    const below: ReturnType<
      typeof AutoMovieEngineMath.prepareSegmentSegmentDistanceBelow
    > = AutoMovieEngineMath.prepareSegmentSegmentDistanceBelow(radius);
    const offsets: readonly number[] = [
      radius / 2,
      AutoMovieEngineMath.adjacentFloat64(radius, false),
      radius,
      AutoMovieEngineMath.adjacentFloat64(radius, true),
      radius * 2,
    ];
    for (const offset of offsets)
      for (const depth of [0, radius / 2]) {
        const otherStart: IAutoMovieVector3 = { x: 0, y: offset, z: depth };
        const otherEnd: IAutoMovieVector3 = { x: 1, y: offset, z: depth };
        const separation: number = AutoMovieEngineMath.segmentSegmentDistance(
          start,
          end,
          otherStart,
          otherEnd,
        );
        TestValidator.equals(
          `${radius} at ${offset}, ${depth}`,
          below(start, end, otherStart, otherEnd),
          separation < radius,
        );
      }
  }
  for (const radius of [-1, 0, Infinity])
    TestValidator.equals(
      `coincident at ${radius}`,
      AutoMovieEngineMath.prepareSegmentSegmentDistanceBelow(radius)(
        start,
        end,
        start,
        end,
      ),
      0 < radius,
    );
}
