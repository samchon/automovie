import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rectangleStorageConstruction } from "./rectangleStorageConstruction";

test("outlines a width by depth floor rectangle about the origin, counterclockwise seen from above", (): void => {
  const corners = rectangleStorageConstruction(0.8, 0.4);
  assert.deepEqual(corners, [
    { x: -0.4, y: 0, z: -0.2 },
    { x: 0.4, y: 0, z: -0.2 },
    { x: 0.4, y: 0, z: 0.2 },
    { x: -0.4, y: 0, z: 0.2 },
  ]);
  // The shoelace area in the x-z plane is width times depth.
  let twice: number = 0;
  for (const [k, a] of corners.entries()) {
    const b = corners[(k + 1) % corners.length];
    assert.ok(b);
    twice += a.x * b.z - b.x * a.z;
  }
  assert.ok(Math.abs(twice / 2 - 0.32) <= 1e-15, `${twice / 2}`);
});
