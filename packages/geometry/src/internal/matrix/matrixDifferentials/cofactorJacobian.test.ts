import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { cofactorJacobian } from "./cofactorJacobian";
import { readJacobianCofactor } from "./readJacobianCofactor";

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, at: number): void => assert.ok(Math.abs(value - expected[at]!) <= 1e-12, `entry ${at}: ${value}`));
}

describe("readJacobianCofactor", () => {
  test("carries area vectors through a map that turns space over", () => {
    // The mirror x -> -x keeps y cross z = x, and turns z cross x = y to z cross -x = -y.
    const { matrix, determinant } = readJacobianCofactor([-1, 0, 0, 0, 1, 0, 0, 0, 1]);
    assert.equal(determinant, -1);
    assert.deepEqual([matrix[0], matrix[4], matrix[8]], [1, -1, -1]);
  });
});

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

  test("returns a rotation as its own cofactor and a fresh matrix each call", () => {
    // An orthogonal matrix of determinant 1 equals its cofactor matrix.
    const quarter: number[] = [0, -1, 0, 1, 0, 0, 0, 0, 1];
    const turned = cofactorJacobian(quarter);
    assert.equal(turned.determinant, 1);
    near(turned.matrix, quarter);
    const shear: number[] = [1, 2, 0, 0, 1, 0, 0, 0, 1];
    const cofactor = cofactorJacobian(shear);
    assert.equal(cofactor.determinant, 1);
    near(cofactor.matrix, [1, 0, 0, -2, 1, 0, 0, 0, 1]);
    cofactor.matrix[0] = 99;
    assert.equal(cofactorJacobian(shear).matrix[0], 1);
  });

  test("refuses a reflection, a collapse and an incomplete Jacobian", () => {
    assert.throws(() => cofactorJacobian([-1, 0, 0, 0, 1, 0, 0, 0, 1]), /orientation/);
    assert.throws(() => cofactorJacobian([1, 0, 0, 0, 0, 0, 0, 0, 1]), /orientation/);
    assert.throws(() => cofactorJacobian([1, 0, 0]), /nine row-major/);
    assert.throws(() => cofactorJacobian([]), /nine row-major/);
    assert.throws(() => cofactorJacobian([1, 0, 0, 0, 1, 0, 0, 0, 1, 0]), /nine row-major/);
  });

  test("refuses determinants outside binary64 and keeps an overflowing cofactor raw", () => {
    for (const scale of [1e-200, 1e308])
      assert.throws(() => cofactorJacobian([scale, 0, 0, 0, scale, 0, 0, 0, scale]), /local surface orientation/);
    // det = 1e308 * 1e-308 * 1e308 is finite, but the middle cofactor 1e308 * 1e308 is not.
    assert.equal(cofactorJacobian([1e308, 0, 0, 0, 1e-308, 0, 0, 0, 1e308]).matrix[4], Infinity);
  });
});
