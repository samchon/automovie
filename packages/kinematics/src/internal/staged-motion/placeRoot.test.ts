import assert from "node:assert/strict";
import { test } from "vitest";

import { placeRoot } from "./placeRoot";

test("a zero or overflowing squared length has no angular speed", () => {
  const place = (z: number) => placeRoot(
    Float64Array.of(1, 2, 3, 0, 0, z, 0),
    Float64Array.of(3, 2, 1, 0, 0, 0, 1),
    0, 3, null,
  );
  for (const z of [0, Number.MAX_VALUE]) {
    const { root, velocity } = place(z);
    assert.deepEqual(root, { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
    assert.deepEqual(velocity, { linear: { x: 3, y: 2, z: 1 }, angular: { x: 0, y: 0, z: 0 } });
  }
  assert.equal(place(2).root.rotation.z, 1);
  // The angle about Z for (0, 0, 2, t) is π − 2 atan(t / 2).
  // Its rate at zero is −1 radian per second, reported in degrees per second.
  assert.equal(place(2).velocity?.angular.z, -180 / Math.PI);
});
