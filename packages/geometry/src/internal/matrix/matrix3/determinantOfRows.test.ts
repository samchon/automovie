import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { determinantOfRows } from "./determinantOfRows";

describe("determinantOfRows", () => {
  test("multiplies a diagonal, zeroes repeated rows and keeps a tiny pivot", () => {
    assert.equal(determinantOfRows([[2, 0, 0], [0, 3, 0], [0, 0, 4]]), 24);
    assert.equal(determinantOfRows([[1, 2, 3], [1, 2, 3], [0, 0, 1]]), 0);
    assert.equal(determinantOfRows([[1e-18, 0, 0], [0, 1, 0], [0, 0, 1]]), 1e-18);
  });
});
