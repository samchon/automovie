import { AutoMovieEngineMath } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { throwsError } from "../../../../test/src/features/internal/predicates";

/**
 * `adjacentFloat64` steps one binary64 encoding up or down (IEEE 754
 * binary64: 52 fraction bits, so the spacing just above 1 is 2^-52 and just
 * below it 2^-53).
 *
 * Scenarios:
 *
 * 1. Unit exponent boundaries carry and borrow on positive and negative encodings.
 * 2. Signed zero and the smallest subnormal step to each other exactly.
 * 3. Stepping past the largest finite double is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers neighbouring encodings around unit magnitude and zero, including signed zero and finite-range exhaustion.
 * @evidence contracts/development/testing.md#behavioral-verification Calls adjacentFloat64 directly for both directions and identifies exact results with Object.is. Calls beyond the largest magnitude require an overflow error.
 * @evidence contracts/development/testing.md#independent-expectations IEEE 754 binary64 spacing is 2^-52 above one and 2^-53 below it. The subnormal spacing is Number.MIN_VALUE. Reversing sign reverses direction, and Object.is distinguishes the two zeros.
 */
export function test_engine_math_adjacent_float64(): void {
  // 1-2. The independent binary64 neighbours.
  for (const [value, upper, expected] of [
    [1, true, 1 + 2 ** -52],
    [1, false, 1 - 2 ** -53],
    [1 - 2 ** -53, true, 1],
    [-1, true, -(1 - 2 ** -53)],
    [-1, false, -(1 + 2 ** -52)],
    [-(1 - 2 ** -53), false, -1],
    [0, true, Number.MIN_VALUE],
    [0, false, -Number.MIN_VALUE],
    [Number.MIN_VALUE, false, 0],
    [-Number.MIN_VALUE, true, -0],
  ] as const)
    TestValidator.predicate(
      `the neighbour of ${value} ${upper ? "above" : "below"}`,
      Object.is(AutoMovieEngineMath.adjacentFloat64(value, upper), expected),
    );

  // 3. Finite neighbour exhaustion.
  for (const [value, upper] of [
    [Number.MAX_VALUE, true],
    [-Number.MAX_VALUE, false],
  ] as const)
    TestValidator.predicate(
      "no finite neighbour past the largest double",
      throwsError(
        (): number => AutoMovieEngineMath.adjacentFloat64(value, upper),
        "overflowing",
      ),
    );
}
