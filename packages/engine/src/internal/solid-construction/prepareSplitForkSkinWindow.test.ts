import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareSplitForkSkinWindow } from "./prepareSplitForkSkinWindow";

describe("prepareSplitForkSkinWindow", () => {
  test("holds one inside and zero outside", () => {
    assert.deepEqual(prepareSplitForkSkinWindow(1, 1, 3), [1, 0, 0]);
    assert.deepEqual(prepareSplitForkSkinWindow(-5, 1, 3), [1, 0, 0]);
    assert.deepEqual(prepareSplitForkSkinWindow(3, 1, 3), [0, 0, 0]);
  });

  test("falls through one half at the middle with peak slope", () => {
    // r^3 (1 + 3t + 6t^2) at t = 1/2 is 1/8 * 4; the slope is -30/16 over the width 2.
    // The curvature crosses zero there as -60 t r (1 - 2t) = -0.
    assert.deepEqual(prepareSplitForkSkinWindow(2, 1, 3), [0.5, -0.9375, -0]);
  });

  test("returns its value's derivatives in x", () => {
  // Central differences: O(h^2) error on unit-sized polynomials.
  const h: number = 1e-4;
    for (const x of [1.3, 2.4, 2.9]) {
      const [a] = prepareSplitForkSkinWindow(x - h, 1, 3);
      const [b, first, second] = prepareSplitForkSkinWindow(x, 1, 3);
      const [c] = prepareSplitForkSkinWindow(x + h, 1, 3);
      assert.ok(Math.abs((c - a) / (2 * h) - first) <= 1e-7);
      assert.ok(Math.abs((c - 2 * b + a) / (h * h) - second) <= 1e-5);
    }
  });
});
