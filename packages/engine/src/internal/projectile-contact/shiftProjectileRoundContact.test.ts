import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { shiftProjectileRoundContact } from "./shiftProjectileRoundContact";

describe("shiftProjectileRoundContact", () => {
  test("moves only the constant term to the new origin", () => {
    const velocity = [f(1n), f(0n), f(0n)] as const;
    const acceleration = [f(0n), f(-5n), f(0n)] as const;
    const shifted = shiftProjectileRoundContact(
      [[f(3n), f(2n), f(1n)], velocity, acceleration],
      [f(1n), f(1n, 2n), f(1n)],
    );
    assert.deepEqual(shifted[0], [f(2n), f(3n, 2n), f(0n)]);
    assert.equal(shifted[1], velocity);
    assert.equal(shifted[2], acceleration);
  });
});
