import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { projectProjectileRoundContact } from "./projectProjectileRoundContact";

describe("projectProjectileRoundContact", () => {
  test("projects each path coefficient on the axis", () => {
    assert.deepEqual(
      projectProjectileRoundContact(
        [
          [f(1n), f(2n), f(3n)],
          [f(0n), f(1n, 2n), f(0n)],
          [f(0n), f(-5n), f(1n)],
        ],
        [f(0n), f(2n), f(1n)],
      ),
      [f(7n), f(1n), f(-9n)],
    );
  });
});
