import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { length } from "./length";

describe("length", () => {
  test("reads the Euclidean norm", () => {
    assert.equal(length({ x: 2, y: 3, z: 6 }), 7);
    assert.equal(length({ x: 0, y: 0, z: 0 }), 0);
  });

  test("keeps the norm where squared components overflow or underflow", () => {
    // Within one rounding of the closed-form 2-3-6-7 norm.
    const huge: number = length({ x: 2e300, y: 3e300, z: 6e300 });
    assert.ok(Math.abs(huge - 7e300) <= 7e300 * 2 ** -52);
    assert.equal(length({ x: 0, y: 5e-320, z: 0 }), 5e-320);
  });
});
