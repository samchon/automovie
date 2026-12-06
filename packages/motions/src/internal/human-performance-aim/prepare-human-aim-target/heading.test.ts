import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { heading } from "./heading";

test("points along +Z at zero and turns toward +X as the yaw grows", () => {
  assert.deepEqual(heading(0), { x: 0, y: 0, z: 1 });
  const quarter = heading(90);
  assert.equal(quarter.x, 1);
  assert.ok(Math.abs(quarter.z) < 1e-15);
  const back = heading(180);
  assert.ok(Math.abs(back.x) < 1e-15 && back.z === -1);
  const left = heading(-90);
  assert.equal(left.x, -1);
});

test("stays a level unit vector", () => {
  for (const degrees of [13, 47.5, -120, 300]) {
    const { x, y, z } = heading(degrees);
    assert.equal(y, 0);
    assert.ok(Math.abs(Math.hypot(x, z) - 1) < 1e-15);
  }
});
