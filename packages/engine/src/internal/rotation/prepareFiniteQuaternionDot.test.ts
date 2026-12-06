import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFiniteQuaternionDot } from "./prepareFiniteQuaternionDot";

describe("prepareFiniteQuaternionDot", () => {
  test("returns the full dot product for a general coefficient", () => {
    assert.equal(prepareFiniteQuaternionDot({ x: 1, y: 2, z: 3, w: 4 })({ x: 1, y: 1, z: 1, w: 1 }), 10);
  });

  test("reads only the single nonzero coefficient", () => {
    // The full sum would add Infinity * 0 = NaN from the other components.
    assert.equal(prepareFiniteQuaternionDot({ x: 2, y: 0, z: 0, w: 0 })({ x: 3, y: Infinity, z: 0, w: 0 }), 6);
    assert.equal(prepareFiniteQuaternionDot({ x: 0, y: -2, z: 0, w: 0 })({ x: Infinity, y: 3, z: 0, w: 0 }), -6);
    assert.equal(prepareFiniteQuaternionDot({ x: 0, y: 0, z: 0.5, w: 0 })({ x: 0, y: 0, z: 3, w: Infinity }), 1.5);
    assert.equal(prepareFiniteQuaternionDot({ x: 0, y: 0, z: 0, w: 4 })({ x: 0, y: 0, z: Infinity, w: 3 }), 12);
  });

  test("falls back to the full sum when the single product is zero", () => {
    // -0 * 2 is -0, while the full sum -0 + 0 + 0 + 0 is +0.
    assert.equal(
      Object.is(prepareFiniteQuaternionDot({ x: 2, y: 0, z: 0, w: 0 })({ x: -0, y: 1, z: 1, w: 1 }), 0),
      true,
    );
  });
});
