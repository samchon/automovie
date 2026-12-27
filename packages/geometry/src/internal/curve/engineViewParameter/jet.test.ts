import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { jet } from "./jet";

describe("jet", () => {
  test("is the identity jet without a map", () => {
    assert.deepEqual(jet(undefined, 3), [1, 0]);
  });

  test("differentiates the signed root map", () => {
    // x = sqrt(s - 1): x' = 1 / (2 sqrt 4) = 1/4, x'' = -1 / (4 4^1.5) = -1/32.
    assert.deepEqual(jet({ type: "root", pole: 1, end: "bottom" }, 5), [0.25, -1 / 32]);
    // x = -sqrt(1 - s) at s = -3: x' = 1/4, x'' = +1/32.
    assert.deepEqual(jet({ type: "root", pole: 1, end: "top" }, -3), [0.25, 1 / 32]);
  });

  test("differentiates the angle map", () => {
    // x = 2 asin(sqrt(a / span)) with a and b the distances to the two ends:
    // x' = 1 / sqrt(ab), x'' = (a - b) / (2 (ab)^1.5). On [0, 4] at s = 2,
    // a = b = 2. On [0, 5] at s = 1, a = 1, b = 4: x'' = -3 / 16.
    assert.deepEqual(jet({ type: "angle", bottom: 0, top: 4 }, 2), [0.5, 0]);
    assert.deepEqual(jet({ type: "angle", bottom: 0, top: 5 }, 1), [0.5, -3 / 16]);
  });

  test("is absent at a singular endpoint", () => {
    assert.equal(jet({ type: "root", pole: 1, end: "bottom" }, 1), null);
    assert.equal(jet({ type: "angle", bottom: 0, top: 4 }, 4), null);
  });
});
