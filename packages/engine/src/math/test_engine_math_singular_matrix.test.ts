import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieSingularDecomposition,
  IAutoMovieSingularMatrixBudget,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";

/**
 * `decomposeSingularMatrix` is a one-sided Jacobi singular value decomposition:
 * singular values in descending order, unit left and right columns whose
 * largest right entry is positive, the numerical rank, and the sweeps it took,
 * refusing malformed input or an exhausted budget.
 *
 * Budget: 16 entries, 30 sweeps, 1e-12 orthogonality.
 *
 * Scenarios:
 *
 * 1. Diag(3, 4) needs no rotation: values (4, 3), its columns swapped in the
 *    factors, rank 2, one sweep to see it is already orthogonal.
 * 2. [[1, 0], [0, 1], [1, 1]] has AᵀA = [[2, 1], [1, 2]], eigenvalues 3 and 1:
 *    values (sqrt 3, 1), right columns (1, 1)/sqrt 2 and (1, -1)/sqrt 2, the
 *    tie in the second broken toward its first entry, and U Σ Vᵀ = A.
 * 3. [[1, 1], [1, 1]] has values (2, 0) and rank 1.
 * 4. The zero matrix has values (0, 0), rank 0 and no sweep.
 * 5. Ragged rows, a zero sweep budget, too few entries, and a single sweep for a
 *    matrix that needs a rotation, are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers sorted factors, sign ties, reconstruction, numerical rank and malformed or exhausted work budgets.
 * @evidence contracts/development/testing.md#behavioral-verification Calls decomposeSingularMatrix on diagonal, tall, repeated-row and zero matrices. Direct calls also exercise malformed rows and entry or sweep limits.
 * @evidence contracts/development/testing.md#independent-expectations The tall fixture has Gram eigenvalues three and one with explicit orthogonal directions. Multiplying the returned factors must rebuild the inputs within 1e-12. The diagonal, dependent and zero matrices have independently known ranks.
 */
export function test_engine_math_singular_matrix(): void {
  const budget: IAutoMovieSingularMatrixBudget = {
    maxEntries: 16,
    maxSweeps: 30,
    orthogonalityTolerance: 1e-12,
  };
  function near(
    actual: readonly number[],
    expected: readonly number[],
  ): boolean {
    return (
      actual.length === expected.length &&
      actual.every((value: number, index: number): boolean =>
        nclose(value, expected[index]!, 1e-12),
      )
    );
  }

  const diagonal: IAutoMovieSingularDecomposition =
    AutoMovieEngineMath.decomposeSingularMatrix(
      [
        [3, 0],
        [0, 4],
      ],
      budget,
    );
  TestValidator.predicate(
    "a diagonal matrix needs no rotation",
    near(diagonal.singularValues, [4, 3]) &&
      near(diagonal.rightColumns[0]!, [0, 1]) &&
      near(diagonal.rightColumns[1]!, [1, 0]) &&
      near(diagonal.leftColumns[0]!, [0, 1]) &&
      near(diagonal.leftColumns[1]!, [1, 0]) &&
      diagonal.numericalRank === 2 &&
      diagonal.sweeps === 1,
  );

  const rows: number[][] = [
    [1, 0],
    [0, 1],
    [1, 1],
  ];
  const tall: IAutoMovieSingularDecomposition =
    AutoMovieEngineMath.decomposeSingularMatrix(rows, budget);
  const reconstructs: boolean = rows.every(
    (row: number[], i: number): boolean =>
      row.every((value: number, j: number): boolean =>
        nclose(
          tall.singularValues.reduce(
            (sum: number, sigma: number, k: number): number =>
              sum +
              tall.leftColumns[k]![i]! * sigma * tall.rightColumns[k]![j]!,
            0,
          ),
          value,
          1e-12,
        ),
      ),
  );
  TestValidator.predicate(
    "a tall matrix decomposes to its eigenvalue square roots and rebuilds",
    near(tall.singularValues, [Math.sqrt(3), 1]) &&
      near(tall.rightColumns[0]!, [Math.SQRT1_2, Math.SQRT1_2]) &&
      near(tall.rightColumns[1]!, [Math.SQRT1_2, -Math.SQRT1_2]) &&
      tall.numericalRank === 2 &&
      reconstructs,
  );

  const ones: IAutoMovieSingularDecomposition =
    AutoMovieEngineMath.decomposeSingularMatrix(
      [
        [1, 1],
        [1, 1],
      ],
      budget,
    );
  const zero: IAutoMovieSingularDecomposition =
    AutoMovieEngineMath.decomposeSingularMatrix(
      [
        [0, 0],
        [0, 0],
      ],
      budget,
    );
  TestValidator.predicate(
    "a rank-one and a zero matrix",
    near(ones.singularValues, [2, 0]) &&
      ones.numericalRank === 1 &&
      near(zero.singularValues, [0, 0]) &&
      zero.numericalRank === 0 &&
      zero.sweeps === 0,
  );

  const skew: number[][] = [
    [1, 1],
    [0, 1],
  ];
  TestValidator.predicate(
    "malformed input and an exhausted budget are refused",
    throwsError(
      (): unknown =>
        AutoMovieEngineMath.decomposeSingularMatrix([[1, 2], [3]], budget),
      "rectangular rows required",
    ) &&
      throwsError(
        (): unknown =>
          AutoMovieEngineMath.decomposeSingularMatrix(skew, {
            ...budget,
            maxSweeps: 0,
          }),
        "work budgets required",
      ) &&
      throwsError(
        (): unknown =>
          AutoMovieEngineMath.decomposeSingularMatrix(rows, {
            ...budget,
            maxEntries: 5,
          }),
        "work budgets required",
      ) &&
      throwsError(
        (): unknown =>
          AutoMovieEngineMath.decomposeSingularMatrix(skew, {
            ...budget,
            maxSweeps: 1,
          }),
        "sweep budget exhausted",
      ),
  );
}
