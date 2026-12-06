import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { raiseSolidBlendGuidePositive } from "./raiseSolidBlendGuidePositive";

describe("raiseSolidBlendGuidePositive", () => {
  test("passes a deficit at or past the width unchanged with unit slope", () => {
    assert.deepEqual(raiseSolidBlendGuidePositive(3, 2), [3, 1, 0]);
    assert.deepEqual(raiseSolidBlendGuidePositive(2, 2), [2, 1, 0]);
  });

  test("starts flat at zero", () => {
    assert.deepEqual(raiseSolidBlendGuidePositive(0, 2), [0, 0, 0]);
  });

  test("returns its value's first and second derivatives in the deficit", () => {
    const h: number = 1e-4;
    for (const d of [0.3, 1, 1.7]) {
      const [a] = raiseSolidBlendGuidePositive(d - h, 2);
      const [b, first, second] = raiseSolidBlendGuidePositive(d, 2);
      const [c] = raiseSolidBlendGuidePositive(d + h, 2);
      assert.ok(Math.abs((c - a) / (2 * h) - first) <= 1e-7);
      assert.ok(Math.abs((c - 2 * b + a) / (h * h) - second) <= 1e-5);
    }
  });

  test("joins the identity with matching value, slope and curvature at the width", () => {
    const [value, first, second] = raiseSolidBlendGuidePositive(2 * (1 - Number.EPSILON), 2);
    assert.ok(Math.abs(value - 2) <= 1e-14 && Math.abs(first - 1) <= 1e-13 && Math.abs(second) <= 1e-13);
  });
});
