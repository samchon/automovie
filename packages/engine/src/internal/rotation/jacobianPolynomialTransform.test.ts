import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { jacobianPolynomialTransform } from "./jacobianPolynomialTransform";

describe("jacobianPolynomialTransform", () => {
  test("adds p r x v and q r x (r x v)", () => {
    // r = +Z, v = +X: r x v = +Y and r x (r x v) = -X, so the result is (1 - q, p, 0).
    assert.deepEqual(
      jacobianPolynomialTransform({ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }, 2, 3),
      { x: -2, y: 2, z: 0 },
    );
  });

  test("keeps a vector along the axis", () => {
    assert.deepEqual(
      jacobianPolynomialTransform({ x: 0, y: 2, z: 0 }, { x: 0, y: 5, z: 0 }, 7, 11),
      { x: 0, y: 5, z: 0 },
    );
  });

  test("returns the vector itself for zero coefficients", () => {
    assert.deepEqual(
      jacobianPolynomialTransform({ x: 1, y: 2, z: 3 }, { x: 4, y: -5, z: 6 }, 0, 0),
      { x: 4, y: -5, z: 6 },
    );
  });
});
