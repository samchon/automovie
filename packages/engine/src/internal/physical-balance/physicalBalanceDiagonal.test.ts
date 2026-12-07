import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { physicalBalanceDiagonal } from "./physicalBalanceDiagonal";

describe("physicalBalanceDiagonal", () => {
  test("puts the value on a 2 x 2 diagonal", () => {
    assert.deepEqual(physicalBalanceDiagonal(3), [
      [3, 0],
      [0, 3],
    ]);
  });
});
