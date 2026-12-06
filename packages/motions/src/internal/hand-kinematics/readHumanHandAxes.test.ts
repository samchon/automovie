import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanHandAxes } from "./readHumanHandAxes";

test("mirrors the outward axis by side and keeps the others", () => {
  const left = readHumanHandAxes("left");
  const right = readHumanHandAxes("right");
  assert.deepEqual(left.out, { x: 1, y: 0, z: 0 });
  assert.deepEqual(right.out, { x: -1, y: 0, z: 0 });
  // Each axis is the opposite of its pair, and the sides mirror only x.
  for (const axes of [left, right]) {
    assert.deepEqual(axes.in, { x: -axes.out.x, y: 0, z: 0 });
    assert.deepEqual(axes.down, { x: 0, y: -axes.up.y, z: 0 });
    assert.deepEqual(axes.back, { x: 0, y: 0, z: -axes.forward.z });
  }
  assert.deepEqual(left.up, right.up);
  assert.deepEqual(left.forward, right.forward);
});
