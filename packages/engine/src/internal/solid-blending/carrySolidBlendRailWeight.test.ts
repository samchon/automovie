import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { carrySolidBlendRailWeight } from "./carrySolidBlendRailWeight";

describe("carrySolidBlendRailWeight", () => {
  test("rises from rest to rest through one half at the middle", () => {
    assert.deepEqual(carrySolidBlendRailWeight(0), [0, 0, 0]);
    assert.deepEqual(carrySolidBlendRailWeight(1), [1, 0, -0]);
    // 10/8 - 15/16 + 6/32 = 1/2; the speed peaks at 30/16 and the acceleration crosses zero.
    assert.deepEqual(carrySolidBlendRailWeight(0.5), [0.5, 1.875, 0]);
  });

  test("returns the derivatives of the quintic smoothstep", () => {
    const h: number = 1e-4;
    for (const t of [0.2, 0.35, 0.8]) {
      const [a] = carrySolidBlendRailWeight(t - h);
      const [b, first, second] = carrySolidBlendRailWeight(t);
      const [c] = carrySolidBlendRailWeight(t + h);
      assert.ok(Math.abs((c - a) / (2 * h) - first) <= 1e-7);
      assert.ok(Math.abs((c - 2 * b + a) / (h * h) - second) <= 1e-5);
    }
  });
});
