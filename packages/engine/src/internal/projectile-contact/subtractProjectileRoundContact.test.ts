import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { subtractProjectileRoundContact } from "./subtractProjectileRoundContact";

describe("subtractProjectileRoundContact", () => {
  test("subtracts exact vectors per component", () => {
    assert.deepEqual(
      subtractProjectileRoundContact([f(1n, 2n), f(1n), f(-3n)], [f(1n, 3n), f(1n), f(1n, 4n)]),
      [f(1n, 6n), f(0n), f(-13n, 4n)],
    );
  });
});
