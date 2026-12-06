import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { decomposeSingularMatrix } from "./decomposeSingularMatrix";

describe("decomposeSingularMatrix", () => {
  const budget = { maxEntries: 100, maxSweeps: 30, orthogonalityTolerance: 1e-12 };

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

  test("refuses budgets, ragged rows and empty matrices", () => {
    assert.throws(() => decomposeSingularMatrix([[1, 2], [3]], budget));
    assert.throws(() => decomposeSingularMatrix([], budget));
    assert.throws(() => decomposeSingularMatrix([[1, 2]], { ...budget, orthogonalityTolerance: 0.5 }));
    assert.throws(() => decomposeSingularMatrix([[1, 2, 3]], { ...budget, maxEntries: 2 }));
  });
});
