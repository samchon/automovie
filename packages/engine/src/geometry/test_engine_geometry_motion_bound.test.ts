import { AutoMovieEngineMotionBound } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * Binds travel to closed coverage and preserves the first exhaustion second.
 *
 * Scenarios:
 * 1. A small span after a large prefix retains its travel and exact end.
 * 2. Equality before a flat span chooses the first attainment. A clipped
 *    window distinguishes shortfall, equality and unrepresentable advance.
 * 3. Missing coverage and discontinuous spans refuse before a query can skip.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Specifies coverage, exact equality and advance resolution.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public prepared window and grid boundary.
 * @evidence contracts/development/testing.md#independent-expectations The dyadic speed 1/4 gives 1/4 metre from 1 to 2 and the following zero-speed span adds nothing.
 */
export function test_engine_geometry_motion_bound(): void {
  const prepared = AutoMovieEngineMotionBound.prepare([
    { start: 0, end: 1, speed: 2 ** 52 },
    { start: 1, end: 2, speed: 0.25 },
    { start: 2, end: 3, speed: 0 },
  ]);
  if (!prepared.success) throw new Error("Expected adjacent spans.");
  const clipped = prepared.value.prepareWindow({ start: 1, end: 2 });
  const flat = prepared.value.prepareWindow({ start: 1, end: 3 });
  if (!clipped.success || !flat.success)
    throw new Error("Expected covered windows.");
  TestValidator.equals(
    "exact subspan travel",
    0.25,
    clipped.value.travel(1, 2),
  );
  TestValidator.equals("window maximum", 0.25, clipped.value.speed);
  TestValidator.equals("terminal equality", 2, clipped.value.advance(1, 0.25));
  TestValidator.equals(
    "first attainment before plateau",
    2,
    flat.value.advance(1, 0.25),
  );
  TestValidator.equals("unreachable gap", Infinity, flat.value.advance(1, 0.5));
  const absentDistance: number | undefined = undefined;
  TestValidator.predicate(
    "unrepresentable step",
    () => flat.value.advance(1, Number.MIN_VALUE) === absentDistance,
  );
  TestValidator.predicate(
    "uncovered travel",
    () => clipped.value.travel(1, 3) === absentDistance,
  );
  TestValidator.equals(
    "terminal grid candidate",
    1,
    AutoMovieEngineMotionBound.nextGrid(clipped.value, [1, 2], 0, 0.25),
  );
  TestValidator.equals(
    "uncovered window",
    false,
    prepared.value.prepareWindow({ start: 2, end: 4 }).success,
  );
  TestValidator.equals(
    "span gap",
    false,
    AutoMovieEngineMotionBound.prepare([
      { start: 0, end: 1, speed: 1 },
      { start: 2, end: 3, speed: 1 },
    ]).success,
  );
}
