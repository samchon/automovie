import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanGroupLength } from "./humanGroupLength";

describe("humanGroupLength", () => {
  test("bounds the Euclidean length from above, within a few ulps of the absolute sum", () => {
    for (let i = 1; i <= 40; i++) {
      const v = { x: Math.sin(i) * i, y: Math.cos(3 * i) / i, z: -Math.sin(7 * i) * 0.01 };
      const sum: number = Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z);
      const length: number = humanGroupLength(v);
      assert.ok(length >= Math.hypot(v.x, v.y, v.z), `${i}`);
      assert.ok(length >= sum && length <= sum * (1 + 4 * Number.EPSILON), `${i}`);
    }
  });

  test("keeps the zero lever exactly zero", () => {
    assert.equal(humanGroupLength({ x: 0, y: -0, z: 0 }), 0);
  });
});
