import {
  AutoMovieEngineKinematics,
  type AutoMovieEngineKinematicsTypes,
} from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { failureType } from "../../../../test/src/features/internal/failureType";
import { nclose } from "../../../../test/src/features/internal/nclose";

export function test_engine_kinematics_solve_resolved_rate(): void {
  const matrix: number[][] = [
    [2, 1, -1],
    [0, 4, 2],
    [0, 0, 5],
  ];
  const right: number[] = [3, -6, 5];
  const scale: number[] = [1, 1, 1];
  const solveTriangular = AutoMovieEngineKinematics.prepareSolveResolvedRate(
    scale,
  );
  const solveWithoutScales = AutoMovieEngineKinematics.prepareSolveResolvedRate(
    [],
  );
  const solveHalfScale = AutoMovieEngineKinematics.prepareSolveResolvedRate([
    0.5,
  ]);
  const solveDoubleScale = AutoMovieEngineKinematics.prepareSolveResolvedRate([
    2,
  ]);
  const solveSingle = AutoMovieEngineKinematics.prepareSolveResolvedRate([1]);
  const solvePair = AutoMovieEngineKinematics.prepareSolveResolvedRate([1, 1]);
  const triangular: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateSolved =
    expectRates("triangular", solveTriangular(matrix, right), [3, -2, 1]);
  assert.ok(
    nclose(triangular.conditionEstimate, 93 / 20, 1e-12),
    "triangular hand-derived condition",
  );
  expectZeros("triangular original residual", triangular.residual);
  expectZeros("triangular scaled residual", triangular.scaledResidual);

  const mixed: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateSolved =
    expectRates(
      "metres and radians",
      AutoMovieEngineKinematics.prepareSolveResolvedRate([2, 1])(
        [
          [1, 2],
          [3, -1],
        ],
        [-1, 11],
      ),
      [3, -2],
    );
  const converted: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateSolved =
    expectRates(
      "millimetres and milliradians",
      AutoMovieEngineKinematics.prepareSolveResolvedRate([2000, 1000])(
        [
          [1000, 2000],
          [3000, -1000],
        ],
        [-1000, 11000],
      ),
      [3, -2],
    );
  for (const result of [mixed, converted]) {
    assert.ok(
      nclose(result.conditionEstimate, 4, 1e-12),
      "physical row scaling preserves condition",
    );
    expectZeros("mixed original residual", result.residual);
    expectZeros("mixed scaled residual", result.scaledResidual);
    assert.ok(
      nclose(result.componentwiseBackwardError, 0, 1e-12) &&
    nclose(result.normwiseBackwardError, 0, 1e-12),
      "finite small backward errors",
    );
  }

  const third: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateSolved =
    expectRates("stored binary64 third", solveSingle([[3]], [1]), [1 / 3]);
  assert.ok(nclose(third.residual[0]!, -(2 ** -54), 0), "third retains actual original residual");
  assert.ok(
    nclose(third.scaledResidual[0]!, -(2 ** -54), 0),
    "third retains actual scaled residual",
  );
  assert.ok(
    nclose(third.inverseDefect, 2 ** -54, 0),
    "third inverse defect is not fabricated zero",
  );
  assert.ok(
    nclose(third.componentwiseBackwardError, 2 ** -55, 0),
    "third componentwise backward error",
  );
  assert.ok(nclose(third.normwiseBackwardError, 2 ** -55, 0), "third normwise backward error");

  assert.deepEqual(
    failureType(solvePair([
    [1, 2],
    [2, 4],
], [3, 6])),
    "singular",
    "dependent rows refuse without a unique rate",
  );
  assert.deepEqual(
    failureType(solveSingle([[0]], [0])),
    "singular",
    "zero task cannot manufacture a zero rate",
  );
  assert.deepEqual(
    failureType(solveWithoutScales([], [])),
    "unsupported",
    "empty relation is unsupported",
  );
  assert.deepEqual(
    failureType(solvePair([
    [1, 0, 0],
    [0, 1, 0],
], [1, 1])),
    "unsupported",
    "rectangular relation is unsupported",
  );
  assert.deepEqual(failureType(solveSingle([[1]], [])), "unsupported", "RHS dimension mismatch");
  assert.deepEqual(
    failureType(solveWithoutScales([[1]], [1])),
    "unsupported",
    "scale dimension mismatch",
  );
  const invalidScales: readonly number[] = [0, -1];
  for (const invalid of invalidScales)
    assert.deepEqual(
      failureType(AutoMovieEngineKinematics.prepareSolveResolvedRate([invalid])([[1]], [1])),
      "unsupported",
      `invalid physical scale ${invalid}`,
    );
  for (const [label, rows, rate, solve] of [
    ["scaled coefficient overflows", [[Number.MAX_VALUE]], [1], solveHalfScale],
    ["scaled goal overflows", [[1]], [Number.MAX_VALUE], solveHalfScale],
    ["scaled coefficient underflows", [[Number.MIN_VALUE]], [1], solveDoubleScale],
    ["scaled goal underflows", [[1]], [Number.MIN_VALUE], solveDoubleScale],
    ["velocity overflows", [[1e-308]], [10], solveSingle],
    [
      "residual magnitude overflows",
      [[Number.MAX_VALUE]],
      [Number.MAX_VALUE],
      solveSingle,
    ],
  ] as const)
    assert.deepEqual(failureType(solve(rows, rate)), "unrepresentable", label);

  triangular.velocity[0] = 99;
  triangular.residual[0] = 99;
  triangular.scaledResidual[0] = 99;
  const fresh: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateSolved =
    expectRates("fresh result", solveTriangular(matrix, right), [3, -2, 1]);
  expectZeros("fresh original residual", fresh.residual);
  expectZeros("fresh scaled residual", fresh.scaledResidual);
  assert.ok(
    matrix.length === 3 &&
    matrix.every((row: number[], index: number): boolean => row.length === 3 &&
        row.every((value: number, column: number): boolean => nclose(value, [
            [2, 1, -1],
            [0, 4, 2],
            [0, 0, 5],
        ][index]![column]!, 0))) &&
    right.every((value: number, index: number): boolean => nclose(value, [3, -6, 5][index]!, 0)) &&
    scale.every((value: number): boolean => nclose(value, 1, 0)),
    "input rows RHS and scales are unchanged",
  );
}

/**
 * Require an actual solved outcome and compare rates to the hand-derived
 * vector.
 */
function expectRates(
  label: string,
  result: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateResult,
  expected: readonly number[],
): AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateSolved {
  if (!result.success)
    throw new Error(`${label}: expected solved, got ${result.type}`);
  assert.deepEqual(result.velocity.length, expected.length, `${label}: coordinate count`);
  assert.deepEqual(result.residual.length, expected.length, `${label}: original residual count`);
  assert.deepEqual(
    result.scaledResidual.length,
    expected.length,
    `${label}: scaled residual count`,
  );
  for (let index: number = 0; index < expected.length; ++index)
    assert.ok(
      nclose(result.velocity[index]!, expected[index]!, 1e-12),
      `${label}: coordinate ${index}`,
    );
  return result;
}

/**
 * A zero residual uses the row's own finite units, without borrowing another
 * solver.
 */
function expectZeros(label: string, values: readonly number[]): void {
  for (let index: number = 0; index < values.length; ++index)
    assert.ok(nclose(values[index]!, 0, 1e-12), `${label}: row ${index}`);
}
