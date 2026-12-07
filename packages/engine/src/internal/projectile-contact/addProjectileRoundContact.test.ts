import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { addProjectileRoundContact } from "./addProjectileRoundContact";

describe("addProjectileRoundContact", () => {
  test("adds exact vectors per component", () => {
    assert.deepEqual(
      addProjectileRoundContact([f(1n, 2n), f(1n), f(-3n)], [f(1n, 3n), f(-1n), f(1n, 4n)]),
      [f(5n, 6n), f(0n), f(-11n, 4n)],
    );
  });
});
