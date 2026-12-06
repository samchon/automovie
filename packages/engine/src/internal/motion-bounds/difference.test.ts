import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { difference } from "./difference";
import { vector } from "./vector";

describe("difference", () => {
  test("subtracts componentwise", () => {
    const d = difference(vector({ x: 0.75, y: 5, z: -1 }), vector({ x: 0.25, y: 7, z: -1 }));
    assert.deepEqual(d.map((p) => roundMotionKeyFraction(p)), [0.5, -2, 0]);
  });

  test("keeps a difference binary64 loses to absorption", () => {
    // 2^53 + 1 is not a binary64 value, so (2^53 + 2) - 1 in binary64 is 2^53 + 2.
    const d = difference(vector({ x: 2 ** 53 + 2, y: 0, z: 0 }), vector({ x: 1, y: 0, z: 0 }));
    assert.equal(d[0].numerator, 2n ** 53n + 1n);
    assert.equal(d[0].denominator, 1n);
  });
});
