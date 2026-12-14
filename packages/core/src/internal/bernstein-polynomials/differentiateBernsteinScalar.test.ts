import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { differentiateBernsteinScalar } from "./differentiateBernsteinScalar";

describe("differentiateBernsteinScalar", () => {
  test("differentiates t^2 to 2t", () => {
    assert.deepEqual(differentiateBernsteinScalar([0, 0, 1]), [0, 2]);
    assert.deepEqual(differentiateBernsteinScalar([0, 0, 1], 3), [0, 6]);
  });

  test("returns the zero constant for a constant", () => {
    assert.deepEqual(differentiateBernsteinScalar([5]), [0]);
  });
});
