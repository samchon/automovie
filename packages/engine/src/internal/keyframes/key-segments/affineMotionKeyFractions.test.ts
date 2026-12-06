import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { MOTION_KEY_ONE, MOTION_KEY_ZERO, makeMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import { affineMotionKeyFractions } from "./affineMotionKeyFractions";

const k = (n: bigint, d: bigint = 1n) => makeMotionKeyFraction(n, d);

describe("affineMotionKeyFractions", () => {
  test("expands A(u) + (start + slope u)(B(u) - A(u)) by coefficients", () => {
    // 1 + u(3 - 1) = 1 + 2u
    assert.deepEqual(affineMotionKeyFractions([k(1n)], [k(3n)], MOTION_KEY_ZERO, MOTION_KEY_ONE), [k(1n), k(2n)]);
    // (1 + u) + (1/2 + u)(u - 1) = 1/2 + u/2 + u²
    assert.deepEqual(
      affineMotionKeyFractions([k(1n), k(1n)], [k(0n), k(2n)], k(1n, 2n), MOTION_KEY_ONE),
      [k(1n, 2n), k(1n, 2n), k(1n)],
    );
  });

  test("pads the shorter polynomial with zeros", () => {
    // 0 + (1 - u)(2 + 3u - 0) = 2 + u - 3u²
    assert.deepEqual(
      affineMotionKeyFractions([], [k(2n), k(3n)], MOTION_KEY_ONE, k(-1n)),
      [k(2n), k(1n), k(-3n)],
    );
  });
});
