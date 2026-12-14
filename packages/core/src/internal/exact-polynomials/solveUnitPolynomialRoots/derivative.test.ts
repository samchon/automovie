import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { derivative } from "./derivative";

describe("derivative", () => {
  test("differentiates ascending coefficients", () => {
    // d/dx (1 + 2x + 3x^2) = 2 + 6x.
    assert.deepEqual(derivative([1n, 2n, 3n]), [2n, 6n]);
  });

  test("returns no coefficient for a constant", () => {
    assert.deepEqual(derivative([5n]), []);
  });
});
