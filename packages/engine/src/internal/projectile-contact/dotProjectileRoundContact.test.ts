import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { dotProjectileRoundContact } from "./dotProjectileRoundContact";

describe("dotProjectileRoundContact", () => {
  test("sums the exact component products", () => {
    assert.deepEqual(
      dotProjectileRoundContact([f(1n, 2n), f(2n), f(-1n)], [f(4n), f(1n, 4n), f(3n)]),
      f(-1n, 2n),
    );
  });
});
