import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareForceExchangePath } from "./prepareForceExchangePath";

describe("prepareForceExchangePath", () => {
  const from = { x: 1, y: 1.2, z: -2 };
  const velocity = { x: 0.5, y: 3, z: -1 };
  const g: number = 9.80665;
  const path = prepareForceExchangePath(from, velocity, g);

  test("leaves from the start point", () => {
    assert.deepEqual(path(0), from);
  });

  test("keeps the horizontal velocity and falls under gravity", () => {
    const h: number = 1e-3;
    for (const t of [0.1, 0.3, 0.7]) {
      const before = path(t - h);
      const at = path(t);
      const after = path(t + h);
      assert.ok(Math.abs((after.x - before.x) / (2 * h) - velocity.x) < 1e-9);
      assert.ok(Math.abs((after.z - before.z) / (2 * h) - velocity.z) < 1e-9);
      assert.ok(Math.abs((after.y - 2 * at.y + before.y) / (h * h) + g) < 1e-6);
    }
  });

  test("peaks when the vertical speed is spent, v / g seconds in", () => {
    const apex: number = velocity.y / g;
    assert.ok(path(apex).y > path(apex - 1e-3).y && path(apex).y > path(apex + 1e-3).y);
    assert.ok(Math.abs(path(apex).y - (from.y + (velocity.y * velocity.y) / (2 * g))) < 1e-12);
  });
});
