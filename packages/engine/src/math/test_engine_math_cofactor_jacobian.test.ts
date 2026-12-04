import { AutoMovieEngineMath } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { throwsError } from "../../../../test/src/features/internal/predicates";

/**
 * `cofactorJacobian` returns det(J) and the cofactor matrix det(J) *
 * inverse(J)^T of a positive-determinant Jacobian.
 *
 * Scenarios:
 *
 * 1. The identity has determinant 1 and cofactor identity.
 * 2. Diag(2, 3, 4) has determinant 24 and cofactor diag(12, 8, 6).
 * 3. A reflection (determinant -1) and a matrix of eight entries are refused.
 * 4. A quarter turn about z [0,-1,0, 1,0,0, 0,0,1] and the shear [1,2,0, 0,1,0,
 *    0,0,1] have determinant 1 and cofactors [0,-1,0, 1,0,0, 0,0,1] and [1,0,0,
 *    -2,1,0, 0,0,1]; the sheared tangent (2,1,0) is orthogonal to the
 *    transported x normal (1,-2,0). Singular, determinant-underflow (1e-200)
 *    and determinant-overflow (1e308) matrices and a nine-entry-less input are
 *    refused, and the returned matrix is separate storage from the input.
 *    Cofactor overflow with a finite determinant stays raw: [1e308,0,0,
 *    0,1e-308,0, 0,0,1e308] has matrix[4] = Infinity.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers cofactor and determinant values, reflected or unrepresentable cases, raw cofactor overflow and result ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Calls cofactorJacobian on explicit row-major arrays. The test mutates one output to check storage ownership and exercises malformed arrays and determinant refusals.
 * @evidence contracts/development/testing.md#independent-expectations Diagonal cofactors are pairwise scale products. The quarter turn and shear give explicit cofactors and a zero tangent dot product. Positive representable determinants distinguish rejected orientation or arithmetic from the admitted raw overflow of one cofactor.
 */
export function test_engine_math_cofactor_jacobian(): void {
  const identity = AutoMovieEngineMath.cofactorJacobian([
    1, 0, 0, 0, 1, 0, 0, 0, 1,
  ]);
  TestValidator.equals("identity determinant", identity.determinant, 1);
  TestValidator.equals(
    "identity cofactor",
    identity.matrix,
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
  );
  const scale = AutoMovieEngineMath.cofactorJacobian([
    2, 0, 0, 0, 3, 0, 0, 0, 4,
  ]);
  TestValidator.equals("scale determinant", scale.determinant, 24);
  TestValidator.equals(
    "scale cofactor",
    scale.matrix,
    [12, 0, 0, 0, 8, 0, 0, 0, 6],
  );
  TestValidator.predicate(
    "reflection",
    throwsError(() =>
      AutoMovieEngineMath.cofactorJacobian([1, 0, 0, 0, 1, 0, 0, 0, -1]),
    ),
  );
  TestValidator.predicate(
    "short",
    throwsError(() =>
      AutoMovieEngineMath.cofactorJacobian([1, 0, 0, 0, 1, 0, 0, 0]),
    ),
  );
  const turn: number[] = [0, -1, 0, 1, 0, 0, 0, 0, 1];
  TestValidator.equals(
    "turn",
    AutoMovieEngineMath.cofactorJacobian(turn).matrix,
    turn,
  );
  const shear: number[] = [1, 2, 0, 0, 1, 0, 0, 0, 1];
  const sheared = AutoMovieEngineMath.cofactorJacobian(shear);
  TestValidator.equals("shear determinant", sheared.determinant, 1);
  TestValidator.equals(
    "shear cofactor",
    sheared.matrix,
    [1, 0, 0, -2, 1, 0, 0, 0, 1],
  );
  TestValidator.equals(
    "tangent stays orthogonal",
    2 * sheared.matrix[0]! + sheared.matrix[3]!,
    0,
  );
  const unit: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const result = AutoMovieEngineMath.cofactorJacobian(unit);
  TestValidator.predicate("owned storage", result.matrix !== unit);
  result.matrix[0] = 99;
  TestValidator.equals(
    "recovers",
    AutoMovieEngineMath.cofactorJacobian(unit).matrix,
    unit,
  );
  for (const input of [
    [1, 0, 0, 0, 0, 0, 0, 0, 1],
    [1e-200, 0, 0, 0, 1e-200, 0, 0, 0, 1e-200],
    [1e308, 0, 0, 0, 1e308, 0, 0, 0, 1e308],
  ])
    TestValidator.predicate(
      "refused",
      throwsError(
        () => AutoMovieEngineMath.cofactorJacobian(input),
        ["local surface orientation"],
      ),
    );
  TestValidator.predicate(
    "nine entries",
    throwsError(
      () => AutoMovieEngineMath.cofactorJacobian([...unit, 0]),
      ["nine row-major"],
    ),
  );
  TestValidator.equals(
    "raw cofactor overflow",
    AutoMovieEngineMath.cofactorJacobian([1e308, 0, 0, 0, 1e-308, 0, 0, 0, 1e308])
      .matrix[4],
    Infinity,
  );
  for (const input of [[], unit.slice(0, 8)])
    TestValidator.predicate(
      "short",
      throwsError(() => AutoMovieEngineMath.cofactorJacobian(input), ["nine row-major"]),
    );
}
