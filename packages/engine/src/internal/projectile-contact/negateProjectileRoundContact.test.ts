import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { negateProjectileRoundContact } from "./negateProjectileRoundContact";

describe("negateProjectileRoundContact", () => {
  test("negates each component", () => {
    assert.deepEqual(negateProjectileRoundContact([f(1n, 2n), f(0n), f(-3n)]), [f(-1n, 2n), f(0n), f(3n)]);
  });
});
