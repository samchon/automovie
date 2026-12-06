import { assert, test } from "../../../../../../../../tooling/test-runner/src/support/unit";
import { perpendicular } from "./perpendicular";

test("turns a horizontal direction a right angle about the vertical, keeping its length", () => {
  for (const direction of [{ x: 1, y: 0, z: 0 }, { x: 0.6, y: 0, z: -0.8 }, { x: -3, y: 0, z: 4 }]) {
    const side = perpendicular(direction);
    assert.equal(side.y, 0);
    assert.equal(side.x * direction.x + side.z * direction.z, 0);
    assert.equal(Math.hypot(side.x, side.z), Math.hypot(direction.x, direction.z));
  }
});

test("reverses the direction when turned twice", () => {
  const twice = perpendicular(perpendicular({ x: 0.6, y: 0, z: -0.8 }));
  assert.deepEqual(twice, { x: -0.6, y: 0, z: 0.8 });
});
