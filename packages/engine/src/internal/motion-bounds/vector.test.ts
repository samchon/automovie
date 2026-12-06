import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { vector } from "./vector";

describe("vector", () => {
  test("holds each binary64 component exactly in x, y, z order", () => {
    const v = vector({ x: 0.1, y: -3, z: 2 ** -1074 });
    assert.deepEqual(v.map((p) => roundMotionKeyFraction(p)), [0.1, -3, 2 ** -1074]);
    assert.equal(v[1].numerator, -3n);
    assert.equal(v[1].denominator, 1n);
  });
});
