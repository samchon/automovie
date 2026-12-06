import {
  AutoMovieEngineMath as MathEngine,
  AutoMovieEngineMatrix2 as Matrix2,
  AutoMovieEngineMatrix3 as Matrix3,
} from "@automovie/engine";
import type { IAutoMovieSingularMatrixBudget } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("row-major matrix operations", () => {
  const rows = [1, 2, 3, 4, 5, 6, 7, 8, 10];
  const transform = [1, 0, 2, 0, 1, -1, 0, 0, 1];
  const point = [2, -3, 4];

  test("uses row order for transpose, transform, product and cross product", () => {
    assert.deepEqual(Matrix3.transpose(rows), [1, 4, 7, 2, 5, 8, 3, 6, 10]);
    assert.deepEqual(Matrix3.apply(rows, point), [8, 17, 30]);
    assert.deepEqual(Matrix3.multiply(rows, transform), [1, 2, 3, 4, 5, 9, 7, 8, 16]);
    assert.deepEqual(Matrix3.multiply(transform, rows), [15, 18, 23, -3, -3, -4, 7, 8, 10]);
    assert.deepEqual(Matrix3.apply(Matrix3.skew([1, 2, 3]), point), [17, 2, -7]);
  });

  test("refuses malformed operand widths and unrepresentable products", () => {
    assert.throws(() => Matrix3.skew([1, 2]), /three-coordinate/);
    assert.throws(() => Matrix3.transpose(rows.slice(1)), /complete row-major matrix/);
    assert.throws(() => Matrix3.multiply(rows, transform.slice(1)), /complete row-major matrices/);
    assert.throws(() => Matrix3.multiply(rows.slice(1), transform), /complete row-major matrices/);
    assert.throws(() => Matrix3.apply(rows, point.slice(1)), /complete matrix/);
    assert.throws(() => Matrix3.apply(rows.slice(1), point), /complete matrix/);
    assert.throws(() => Matrix3.multiply(diagonal(Number.MAX_VALUE, 1, 1), diagonal(2, 1, 1)));
  });

  test("inverts a two-by-two matrix and detects dependent three-by-three rows", () => {
    const inverse = Matrix2.inverse([[4, 7], [2, 6]]);
    vectorNear(inverse.flat(), [0.6, -0.7, -0.2, 0.4]);
    assert.equal(Matrix3.determinantOfRows([[2, 0, 0], [0, 3, 0], [0, 0, 4]]), 24);
    assert.equal(Matrix3.determinantOfRows([[1, 2, 3], [1, 2, 3], [0, 0, 1]]), 0);
    assert.equal(Matrix3.determinantOfRows([[1e-18, 0, 0], [0, 1, 0], [0, 0, 1]]), 1e-18);
  });

  test("decomposes a finite binary64 value into its signed integer and exponent", () => {
    for (const [value, significand, exponent] of [
      [0, 0n, -1074],
      [-Number.MIN_VALUE, -1n, -1074],
      [0.5, 1n << 52n, -53],
      [-3, -(3n << 51n), -51],
      [Number.MAX_VALUE, (1n << 53n) - 1n, 971],
    ] as const)
      assert.deepEqual(MathEngine.decomposeFiniteBinary64(value), { significand, exponent });
  });
});

describe("determinant and cofactor", () => {
  test("retains orientation in cancellation and finite results across exponent extremes", () => {
    const delta = 2 ** -40;
    // Subtracting the first row from the others leaves two diagonal delta terms.
    const rows = [1, 1, 1, 1, 1 + delta, 1, 1, 1, 1 + delta];
    near(MathEngine.determinantMatrix3(rows), delta ** 2, delta ** 2 * 1e-12);
    near(MathEngine.determinantMatrix3(swapFirstRows(rows)), -(delta ** 2), delta ** 2 * 1e-12);
    assert.equal(MathEngine.determinantMatrix3([1, 2, 3, 1, 2, 3, 4, 5, 6]), 0);
    near(MathEngine.determinantMatrix3(diagonal(2 ** 800, 2 ** 800, 2 ** -1000)), 2 ** 600, 2 ** 600 * 1e-12);
    const underflow = [2 ** -800, 0, 2 ** 300, 0, 2 ** -800, 0, 2 ** -101, 0, 2 ** 1000];
    assert.equal(MathEngine.determinantMatrix3(underflow), 2 ** -601);
    assert.equal(MathEngine.determinantMatrix3(swapFirstRows(underflow)), -(2 ** -601));
    assert.throws(() => MathEngine.determinantMatrix3(rows.slice(1)));
    assert.throws(() => MathEngine.determinantMatrix3(diagonal(2 ** -400, 2 ** -400, 2 ** -400)));
  });

  test("produces the cofactor's reciprocal scales and preserves tangent orthogonality", () => {
    const scaled = MathEngine.cofactorJacobian(diagonal(2, 3, 4));
    assert.equal(scaled.determinant, 24);
    vectorNear(scaled.matrix, diagonal(12, 8, 6));
    // A rotation is orthogonal with determinant 1, so it is its own cofactor.
    const quarter = [0, -1, 0, 1, 0, 0, 0, 0, 1];
    const turned = MathEngine.cofactorJacobian(quarter);
    assert.equal(turned.determinant, 1);
    vectorNear(turned.matrix, quarter);
    const shear = [1, 2, 0, 0, 1, 0, 0, 0, 1];
    const cofactor = MathEngine.cofactorJacobian(shear);
    assert.equal(cofactor.determinant, 1);
    vectorNear(cofactor.matrix, [1, 0, 0, -2, 1, 0, 0, 0, 1]);
    near(2 * cofactor.matrix[0]! + cofactor.matrix[3]!, 0);
    cofactor.matrix[0] = 99;
    near(MathEngine.cofactorJacobian(shear).matrix[0]!, 1);
  });

  test("rejects bad orientation or width and retains raw cofactor overflow", () => {
    for (const scale of [
      diagonal(1, 1, -1), diagonal(1, 0, 1),
      diagonal(1e-200, 1e-200, 1e-200), diagonal(1e308, 1e308, 1e308),
    ])
      assert.throws(() => MathEngine.cofactorJacobian(scale), /local surface orientation/);
    for (const input of [[], [...diagonal(1, 1, 1), 0]])
      assert.throws(() => MathEngine.cofactorJacobian(input), /nine row-major/);
    assert.equal(MathEngine.cofactorJacobian(diagonal(1e308, 1e-308, 1e308)).matrix[4], Infinity);
  });
});

describe("linear systems", () => {
  test("reuses coefficients, pivots a zero lead and uses relative numerical scale", () => {
    const rows = [[2, 1], [1, 3]];
    const solve = MathEngine.prepareLinearSystem(rows);
    assert.ok(solve);
    vectorNear(solve([3, 5]), [0.8, 1.4]);
    vectorNear(solve([1, 3]), [0, 1]);
    vectorNear(MathEngine.solveLinearSystem(rows, [3, 5]), [0.8, 1.4]);
    vectorNear(MathEngine.prepareLinearSystem([[0, 1], [1, 0]])?.([2, 3]) ?? null, [3, 2]);
    vectorNear(
      MathEngine.prepareLinearSystem([[1e-20, 0], [0, 2e-20]])?.([1e-20, 4e-20]) ?? null,
      [1, 2],
    );
    assert.equal(MathEngine.prepareLinearSystem([[1, 2], [2, 4]]), null);
    assert.equal(MathEngine.solveLinearSystem([[1, 2], [2, 4]], [1, 2]), null);
    assert.deepEqual(MathEngine.prepareLinearSystem([])?.([]), []);
  });
});

describe("singular decomposition", () => {
  const budget: IAutoMovieSingularMatrixBudget = {
    maxEntries: 16, maxSweeps: 30, orthogonalityTolerance: 1e-12,
  };

  test("sorts singular values, reconstructs a tall matrix and identifies rank loss", () => {
    const diagonal = MathEngine.decomposeSingularMatrix([[3, 0], [0, 4]], budget);
    vectorNear(diagonal.singularValues, [4, 3]);
    vectorNear(diagonal.leftColumns[0]!, [0, 1]);
    vectorNear(diagonal.rightColumns[0]!, [0, 1]);
    assert.equal(diagonal.sweeps, 1);

    const rows = [[1, 0], [0, 1], [1, 1]];
    const tall = MathEngine.decomposeSingularMatrix(rows, budget);
    vectorNear(tall.singularValues, [Math.sqrt(3), 1]);
    assert.equal(tall.numericalRank, 2);
    for (const [i, row] of rows.entries())
      for (const [j, expected] of row.entries())
        near(tall.singularValues.reduce(
          (sum, value, k) => sum + tall.leftColumns[k]![i]! * value * tall.rightColumns[k]![j]!,
          0,
        ), expected);
    for (const [matrix, expected, rank] of [
      [[[1, 1], [1, 1]], [2, 0], 1],
      [[[0, 0], [0, 0]], [0, 0], 0],
    ] as const) {
      const result = MathEngine.decomposeSingularMatrix(matrix, budget);
      vectorNear(result.singularValues, expected);
      assert.equal(result.numericalRank, rank);
    }
  });

  test("refuses irregular matrices, insufficient entry limits and exhausted sweeps", () => {
    const rows = [[1, 1], [0, 1]];
    assert.throws(() => MathEngine.decomposeSingularMatrix([[1, 2], [3]], budget), /rectangular rows required/);
    assert.throws(() => MathEngine.decomposeSingularMatrix(rows, { ...budget, maxSweeps: 0 }), /work budgets required/);
    assert.throws(() => MathEngine.decomposeSingularMatrix(rows, { ...budget, maxEntries: 3 }), /work budgets required/);
    assert.throws(() => MathEngine.decomposeSingularMatrix(rows, { ...budget, maxSweeps: 1 }), /sweep budget exhausted/);
  });
});

function diagonal(x: number, y: number, z: number): number[] {
  return [x, 0, 0, 0, y, 0, 0, 0, z];
}

function swapFirstRows(flat: readonly number[]): number[] {
  return [...flat.slice(3, 6), ...flat.slice(0, 3), ...flat.slice(6)];
}

function vectorNear(actual: readonly number[] | null, expected: readonly number[]): void {
  assert.ok(actual);
  assert.equal(actual.length, expected.length);
  for (const [index, value] of actual.entries()) near(value, expected[index]!);
}

function near(actual: number, expected: number, tolerance: number = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `Expected ${actual} within ${tolerance} of ${expected}.`);
}
