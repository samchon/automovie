import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { decomposeSingularMatrix } from "./decomposeSingularMatrix";

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, at: number): void => assert.ok(Math.abs(value - expected[at]!) <= 1e-12, `entry ${at}: ${value}`));
}

describe("decomposeSingularMatrix", () => {
  const budget = { maxEntries: 100, maxSweeps: 30 };

  test("orders a diagonal matrix's values descending", () => {
    const found = decomposeSingularMatrix([[3, 0], [0, -4]], budget);
    assert.ok(Math.abs(found.singularValues[0]! - 4) <= 1e-14 && Math.abs(found.singularValues[1]! - 3) <= 1e-14);
    assert.equal(found.numericalRank, 2);
  });

  test("finds rank one for proportional rows, with σ = ‖A‖_F", () => {
    // [[1, 2], [2, 4]] = 5 u vᵀ with u = v = (1, 2)/√5.
    const found = decomposeSingularMatrix([[1, 2], [2, 4]], budget);
    assert.ok(Math.abs(found.singularValues[0]! - 5) <= 1e-13);
    assert.ok(found.singularValues[1]! <= 1e-13);
    assert.equal(found.numericalRank, 1);
  });

  test("returns orthonormal right columns that reconstruct the matrix", () => {
    const rows: number[][] = [[2, -1, 0], [1, 3, 1], [0, 1, -2], [1, 0, 1]];
    const found = decomposeSingularMatrix(rows, budget);
    for (let i: number = 0; i < 3; i++)
      for (let j: number = 0; j < 3; j++) {
        const dot: number = found.rightColumns[i]!.reduce((s: number, v: number, k: number) => s + v * found.rightColumns[j]![k]!, 0);
        assert.ok(Math.abs(dot - (i === j ? 1 : 0)) <= 1e-12, `V${i}·V${j}`);
      }
    // The Frobenius norm is the root sum of squared singular values.
    const frobenius: number = Math.hypot(...rows.flat());
    assert.ok(Math.abs(Math.hypot(...found.singularValues) - frobenius) <= 1e-12);
    assert.ok(found.relativeReconstructionResidual <= 8e-12);
  });

  test("gives a diagonal matrix unit columns in one sweep", () => {
    const found = decomposeSingularMatrix([[3, 0], [0, 4]], budget);
    near(found.singularValues, [4, 3]);
    near(found.leftColumns[0]!, [0, 1]);
    near(found.rightColumns[0]!, [0, 1]);
    assert.equal(found.sweeps, 1);
  });

  test("reconstructs a tall matrix from its factors and ranks a zero matrix at zero", () => {
    const rows: number[][] = [[1, 0], [0, 1], [1, 1]];
    const tall = decomposeSingularMatrix(rows, budget);
    // A^T A = [[2, 1], [1, 2]] has eigenvalues 3 and 1.
    near(tall.singularValues, [Math.sqrt(3), 1]);
    assert.equal(tall.numericalRank, 2);
    for (const [i, row] of rows.entries())
      for (const [j, expected] of row.entries()) {
        const entry: number = tall.singularValues.reduce(
          (sum: number, value: number, k: number): number => sum + tall.leftColumns[k]![i]! * value * tall.rightColumns[k]![j]!,
          0,
        );
        assert.ok(Math.abs(entry - expected) <= 1e-12, `A[${i}][${j}] ${entry}`);
      }
    const same = decomposeSingularMatrix([[1, 1], [1, 1]], budget);
    near(same.singularValues, [2, 0]);
    assert.equal(same.numericalRank, 1);
    const zero = decomposeSingularMatrix([[0, 0], [0, 0]], budget);
    near(zero.singularValues, [0, 0]);
    assert.equal(zero.numericalRank, 0);
  });

  test("names ragged rows, short budgets and an exhausted sweep budget", () => {
    const tight = { maxEntries: 16, maxSweeps: 30 };
    const rows: number[][] = [[1, 1], [0, 1]];
    assert.throws(() => decomposeSingularMatrix([[1, 2], [3]], tight), /rectangular rows required/);
    assert.throws(() => decomposeSingularMatrix(rows, { ...tight, maxSweeps: 0 }), /work budgets required/);
    assert.throws(() => decomposeSingularMatrix(rows, { ...tight, maxEntries: 3 }), { termination: "exhausted" });
    assert.throws(() => decomposeSingularMatrix(rows, { ...tight, maxSweeps: 1 }), { termination: "exhausted", message: /sweep budget/ });
  });

  test("ends the rotations of short columns at 64 epsilons", () => {
    const found = decomposeSingularMatrix([[2, -1], [1, 3]], budget);
    assert.equal(found.orthogonalityTolerance, 64 * Number.EPSILON);
    assert.ok(found.maximumActiveColumnCorrelation <= found.orthogonalityTolerance);
  });

  test("refuses budgets, ragged rows and empty matrices", () => {
    assert.throws(() => decomposeSingularMatrix([[1, 2], [3]], budget));
    assert.throws(() => decomposeSingularMatrix([], budget), { termination: "missingEvidence" });
    assert.throws(() => decomposeSingularMatrix([[1, 2, 3]], { ...budget, maxEntries: 2 }));
  });

  test("decomposes a 120x24 design matrix accurately within budget", () => {
    const height: number = 120;
    const width: number = 24;
    const rows: number[][] = Array.from({ length: height }, (_: unknown, r: number): number[] =>
      Array.from({ length: width }, (__: unknown, c: number): number =>
        Math.sin((r + 1) * 0.13 + (c + 1) * 0.29) + 0.25 * Math.cos((r - c) * 0.07),
      ),
    );
    const found = decomposeSingularMatrix(rows, {
      maxEntries: height * width,
      maxSweeps: 30,
    });
    // A product of two columns with 120 entries is uncertain by 120 eps.
    assert.equal(found.orthogonalityTolerance, 120 * Number.EPSILON);
    assert.ok(found.maximumActiveColumnCorrelation <= found.orthogonalityTolerance);
    assert.equal(found.singularValues.length, width);
    assert.ok(found.relativeReconstructionResidual <= 8e-12);
    for (let i: number = 1; i < width; ++i)
      assert.ok(found.singularValues[i - 1]! >= found.singularValues[i]!);
  });

  test("tracks column norms across sweeps and avoids per-entry reconstruction hypot sqrts", () => {
    const height: number = 120;
    const width: number = 24;
    const rows: number[][] = Array.from({ length: height }, (_: unknown, r: number): number[] =>
      Array.from({ length: width }, (__: unknown, c: number): number =>
        Math.sin((r + 1) * 0.13 + (c + 1) * 0.29) + 0.25 * Math.cos((r - c) * 0.07),
      ),
    );
    const origSqrt = Math.sqrt;
    let sqrtCalls: number = 0;
    Math.sqrt = ((x: number): number => {
      ++sqrtCalls;
      return origSqrt(x);
    }) as typeof Math.sqrt;
    let found!: ReturnType<typeof decomposeSingularMatrix>;
    try {
      found = decomposeSingularMatrix(rows, {
        maxEntries: height * width,
        maxSweeps: 30,
      });
    } finally {
      Math.sqrt = origSqrt;
    }
    assert.ok(
      sqrtCalls <= 3500,
      `expected <= 3500 Math.sqrt calls on 120x24 SVD, got ${sqrtCalls}`,
    );
    assert.ok(found.relativeReconstructionResidual <= 8e-12);
    assert.ok(found.maximumActiveColumnCorrelation <= found.orthogonalityTolerance);
  });
});
