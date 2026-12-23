import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { latticeCuts } from "./latticeCuts";

describe("latticeCuts", () => {
  test("adds the lattice lines strictly inside the span between its ends", () => {
    assert.deepEqual(latticeCuts(0.5, 3.5, 0, 1, 5), [0.5, 1, 2, 3, 3.5]);
    // A line that rounding keeps from an end is the end itself, at any size.
    for (const size of [2 ** -30, 1, 2 ** 30]) {
      const start: number = (1 - Number.EPSILON) * size;
      assert.deepEqual(latticeCuts(start, 3 * size, 0, size, 5), [start, 2 * size, 3 * size]);
      const early: number = (1 - 1e-12) * size;
      assert.deepEqual(latticeCuts(early, 3 * size, 0, size, 5), [early, size, 2 * size, 3 * size]);
    }
    assert.deepEqual(latticeCuts(1, 3, 0, 1, 5), [1, 2, 3]);
    assert.deepEqual(latticeCuts(1 + 1e-11, 3, 0, 1, 5), [1 + 1e-11, 2, 3]);
  });

  test("returns only the ends for a lattice outside the span and sorts a reversed lattice", () => {
    assert.deepEqual(latticeCuts(0, 1, 5, 1, 3), [0, 1]);
    assert.deepEqual(latticeCuts(0, 4, 3, -1, 3), [0, 1, 2, 3, 4]);
  });
});
