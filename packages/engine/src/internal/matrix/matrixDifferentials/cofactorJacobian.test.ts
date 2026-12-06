import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { cofactorJacobian } from "./cofactorJacobian";

describe("cofactorJacobian", () => {
  test("returns the determinant and the cofactor rows of a stretch", () => {
    // diag(2, 3, 4): det 24, cofactors 3·4, 2·4, 2·3 on the diagonal.
    assert.deepStrictEqual(cofactorJacobian([2, 0, 0, 0, 3, 0, 0, 0, 4]), {
      determinant: 24,
      matrix: [12, 0, 0, 0, 8, 0, 0, 0, 6],
    });
  });

  test("keeps cofactorᵀ · J = det · I for a shear", () => {
    const jacobian: number[] = [1, 2, 0, 0, 1, 3, 0, 0, 2];
    const { determinant, matrix } = cofactorJacobian(jacobian);
    assert.equal(determinant, 2);
    for (let row: number = 0; row < 3; ++row)
      for (let column: number = 0; column < 3; ++column) {
        let sum: number = 0;
        for (let k: number = 0; k < 3; ++k)
          sum += matrix[3 * k + row]! * jacobian[3 * k + column]!;
        assert.equal(sum, row === column ? determinant : 0);
      }
  });

  test("refuses a reflection, a collapse and an incomplete Jacobian", () => {
    assert.throws(() => cofactorJacobian([-1, 0, 0, 0, 1, 0, 0, 0, 1]), /orientation/);
    assert.throws(() => cofactorJacobian([1, 0, 0, 0, 0, 0, 0, 0, 1]), /orientation/);
    assert.throws(() => cofactorJacobian([1, 0, 0]), /nine row-major/);
  });
});
