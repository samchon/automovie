import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { MOTION_KEY_ZERO, roundMotionKeyFraction, toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { addScaled } from "./addScaled";
import { vector } from "./vector";

describe("addScaled", () => {
  test("adds the second vector scaled by the factor", () => {
    const sum = addScaled(vector({ x: 1, y: 2, z: 3 }), vector({ x: 2, y: -1, z: 0.5 }), toMotionKeyFraction(4));
    assert.deepEqual(sum.map((p) => roundMotionKeyFraction(p)), [9, -2, 5]);
  });

  test("returns the first vector's values at zero scale", () => {
    const sum = addScaled(vector({ x: 1, y: 2, z: 3 }), vector({ x: 9, y: 9, z: 9 }), MOTION_KEY_ZERO);
    assert.deepEqual(sum.map((p) => roundMotionKeyFraction(p)), [1, 2, 3]);
  });
});
