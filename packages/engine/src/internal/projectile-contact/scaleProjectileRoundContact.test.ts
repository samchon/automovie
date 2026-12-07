import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { scaleProjectileRoundContact } from "./scaleProjectileRoundContact";

describe("scaleProjectileRoundContact", () => {
  test("multiplies each component by an exact factor", () => {
    assert.deepEqual(
      scaleProjectileRoundContact([f(1n, 2n), f(0n), f(-3n)], f(2n, 3n)),
      [f(1n, 3n), f(0n), f(-2n)],
    );
  });
});
