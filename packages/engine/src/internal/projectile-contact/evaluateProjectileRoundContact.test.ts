import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { evaluateProjectileRoundContact } from "./evaluateProjectileRoundContact";

describe("evaluateProjectileRoundContact", () => {
  test("evaluates c0 + c1 t + c2 t^2 exactly", () => {
    // 1 + 2t - 4t^2 at t = 1/2: 1 + 1 - 1 = 1
    assert.deepEqual(evaluateProjectileRoundContact([f(1n), f(2n), f(-4n)], f(1n, 2n)), f(1n));
    // 1/3 + 0t + 3t^2 at t = 1/3: 1/3 + 1/3 = 2/3
    assert.deepEqual(evaluateProjectileRoundContact([f(1n, 3n), f(0n), f(3n)], f(1n, 3n)), f(2n, 3n));
  });
});
