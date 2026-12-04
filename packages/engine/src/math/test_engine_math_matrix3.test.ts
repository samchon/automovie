import {
  AutoMovieEngineMath,
  AutoMovieEngineMatrix2,
  AutoMovieEngineMatrix3,
} from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose, throwsError } from "../../../../test/src/features/internal/predicates";

/**
 * `AutoMovieEngineMatrix3` row-major 3 x 3 actions keep their order.
 *
 * Matrices: A = [1,2,3, 4,5,6, 7,8,10], B = [1,0,2, 0,1,-1, 0,0,1]; point (2,
 * -3, 4).
 *
 * Scenarios:
 *
 * 1. The transpose of A is [1,4,7, 2,5,8, 3,6,10]; A applied to the point is (8,
 *    17, 30), by row 1: 2 - 6 + 12, row 2: 8 - 15 + 24, row 3: 14 - 24 + 40.
 * 2. A x B is [1,2,3, 4,5,9, 7,8,16] and applying it to the point gives (8, 29,
 *    54); B x A is [15,18,23, -3,-3,-4, 7,8,10], so the order matters.
 * 3. The cross-product matrix of (1, 2, 3) applied to the point is the cross
 *    product (17, 2, -7).
 * 4. Wrong lengths and finite-input overflow are refused. The next valid call is
 *    unaffected.
 * 5. The shared exact binary64 decoder, which the determinant fallback and the
 *    archetype mass and fracture arithmetic read, splits zero, the signed least
 *    subnormal, 1, 0.5, ±3 and `Number.MAX_VALUE` into their signed significand
 *    and exponent: 1 is 2^52 times 2^-52 and 3 is 3 * 2^51 times 2^-51.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers row-major transpose, ordered products and matrix-vector actions, with wrong-length and overflowing inputs.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the four Matrix3 operations with finite inputs, then checks wrong-length operands at each entry. Separate finite-input overflow is refused and a following valid call still succeeds.
 * @evidence contracts/development/testing.md#independent-expectations Transposing swaps row and column indices. Explicit row dot products give (8, 17, 30) and the two ordered products differ. The skew action is the hand-computed cross product (17, 2, -7).
 */
export function test_engine_math_matrix3(): void {
  const binaryValues: readonly (readonly [number, bigint, number])[] = [
    [0, 0n, -1074],
    [Number.MIN_VALUE, 1n, -1074],
    [-Number.MIN_VALUE, -1n, -1074],
    [1, 1n << 52n, -52],
    [0.5, 1n << 52n, -53],
    [3, 3n << 51n, -51],
    [-3, -(3n << 51n), -51],
    [Number.MAX_VALUE, (1n << 53n) - 1n, 971],
  ];
  for (const [converted, significand, exponent] of binaryValues) {
    const actual: ReturnType<
      typeof AutoMovieEngineMath.decomposeFiniteBinary64
    > = AutoMovieEngineMath.decomposeFiniteBinary64(converted);
    TestValidator.predicate(
      `finite binary64 decomposition of ${converted}`,
      actual.significand === significand && actual.exponent === exponent,
    );
  }

  const inverse: AutoMovieEngineMatrix2.MutableMatrix =
    AutoMovieEngineMatrix2.inverse([
      [4, 7],
      [2, 6],
    ]);
  TestValidator.predicate(
    "shared cofactor expansion keeps the inverse, row order and singular cases",
    nclose(inverse[0][0], 0.6, 1e-15) &&
      nclose(inverse[0][1], -0.7, 1e-15) &&
      nclose(inverse[1][0], -0.2, 1e-15) &&
      nclose(inverse[1][1], 0.4, 1e-15) &&
      AutoMovieEngineMatrix3.determinantOfRows([
        [2, 0, 0],
        [0, 3, 0],
        [0, 0, 4],
      ]) === 24 &&
      AutoMovieEngineMatrix3.determinantOfRows([
        [1, 2, 3],
        [1, 2, 3],
        [0, 0, 1],
      ]) === 0 &&
      AutoMovieEngineMatrix3.determinantOfRows([
        [1e-18, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ]) === 1e-18,
  );
  const left: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 10];
  const right: number[] = [1, 0, 2, 0, 1, -1, 0, 0, 1];
  const point: number[] = [2, -3, 4];
  TestValidator.equals(
    "transpose",
    AutoMovieEngineMatrix3.transpose(left),
    [1, 4, 7, 2, 5, 8, 3, 6, 10],
  );
  TestValidator.equals(
    "apply",
    AutoMovieEngineMatrix3.apply(left, point),
    [8, 17, 30],
  );
  const product: number[] = AutoMovieEngineMatrix3.multiply(left, right);
  TestValidator.equals("A x B", product, [1, 2, 3, 4, 5, 9, 7, 8, 16]);
  TestValidator.equals(
    "apply product",
    AutoMovieEngineMatrix3.apply(product, point),
    [8, 29, 54],
  );
  TestValidator.equals(
    "B x A",
    AutoMovieEngineMatrix3.multiply(right, left),
    [15, 18, 23, -3, -3, -4, 7, 8, 10],
  );
  TestValidator.equals(
    "skew",
    AutoMovieEngineMatrix3.apply(AutoMovieEngineMatrix3.skew([1, 2, 3]), point),
    [17, 2, -7],
  );
  TestValidator.predicate(
    "short transpose",
    throwsError(() => AutoMovieEngineMatrix3.transpose([1, 2])),
  );
  const malformed: [number[], number[]][] = [
    [left.slice(0, 8), point.slice(0, 2)],
  ];
  for (const [index, [matrix, vector]] of malformed.entries())
    TestValidator.predicate(
      `operands must have their declared lengths at case ${index}`,
      throwsError(
        (): number[] => AutoMovieEngineMatrix3.skew(vector),
        "three-coordinate",
      ) &&
        throwsError(
          (): number[] => AutoMovieEngineMatrix3.transpose(matrix),
          "complete row-major matrix",
        ) &&
        throwsError(
          (): number[] => AutoMovieEngineMatrix3.multiply(matrix, right),
          "complete row-major matrices",
        ) &&
        throwsError(
          (): number[] => AutoMovieEngineMatrix3.multiply(right, matrix),
          "complete row-major matrices",
        ) &&
        throwsError(
          (): number[] => AutoMovieEngineMatrix3.apply(matrix, point),
          "complete matrix",
        ) &&
        throwsError(
          (): number[] => AutoMovieEngineMatrix3.apply(left, vector),
          "complete matrix",
        ),
    );
  TestValidator.predicate(
    "overflow",
    throwsError(() =>
      AutoMovieEngineMatrix3.multiply(
        [Number.MAX_VALUE, 0, 0, 0, 1, 0, 0, 0, 1],
        [2, 0, 0, 0, 1, 0, 0, 0, 1],
      ),
    ),
  );
  TestValidator.equals(
    "recovers",
    AutoMovieEngineMatrix3.apply(left, point),
    [8, 17, 30],
  );
}
