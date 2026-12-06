import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { crossProjectileRoundContact } from "./crossProjectileRoundContact";

describe("crossProjectileRoundContact", () => {
  test("turns x onto y into z", () => {
    assert.deepEqual(
      crossProjectileRoundContact([f(1n), f(0n), f(0n)], [f(0n), f(1n), f(0n)]),
      [f(0n), f(0n), f(1n)],
    );
  });

  test("crosses exact rational vectors", () => {
    // (1/2, 1, 0) x (0, 1/3, 2) = (2, -1, 1/6)
    assert.deepEqual(
      crossProjectileRoundContact([f(1n, 2n), f(1n), f(0n)], [f(0n), f(1n, 3n), f(2n)]),
      [f(2n), f(-1n), f(1n, 6n)],
    );
  });
});
