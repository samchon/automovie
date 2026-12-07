import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { cross } from "./cross";

describe("cross", () => {
  test("is the right-handed cross product", () => {
    assert.deepEqual(cross([1, 0, 0], [0, 1, 0]), [0, 0, 1]);
    assert.deepEqual(cross([0, 1, 0], [1, 0, 0]), [0, 0, -1]);
    assert.deepEqual(cross([2, 3, 4], [5, 6, 7]), [-3, 6, -3]);
  });
});
