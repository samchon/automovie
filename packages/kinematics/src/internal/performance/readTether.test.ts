import assert from "node:assert/strict";
import { test } from "vitest";

import { readTether } from "./readTether";

// MuJoCo da8449a1, engine_vis_visualize_test.cc:703-724, adapted to Y up.
test("slack spans sag in the suspension plane and taut spans stay straight", () => {
  const a = { x: 0, y: 1, z: 0 };
  const b = { x: 2, y: 1, z: 0 };
  const span = readTether(a, b, 3)!;
  assert.equal(span.taut, false);
  assert.deepEqual(span.points[0], a);
  assert.deepEqual(span.points.at(-1), b);
  assert.ok(span.points.length > 2);
  assert.ok(span.points.slice(1, -1).every((p) => p.y < 1 && p.z === 0));
  for (const length of [1, 2]) {
    const straight = readTether(a, b, length)!;
    assert.equal(straight.taut, true);
    assert.deepEqual(straight.points, [a, b]);
  }
  const above = { ...a, y: 2 };
  const low = { ...a, y: 0 };
  assert.deepEqual(readTether(a, above, 3)?.points, [a, low, above]);
  assert.deepEqual(readTether(above, a, 3)?.points, [above, low, a]);
  assert.equal(readTether(a, b, -1), null);
});
