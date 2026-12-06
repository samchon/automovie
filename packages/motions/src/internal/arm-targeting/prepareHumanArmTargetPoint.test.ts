import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmTargetPoint } from "./prepareHumanArmTargetPoint";

describe("prepareHumanArmTargetPoint", () => {
  const point = { x: 0.3, y: 1.2, z: 0.4 };
  const read = prepareHumanArmTargetPoint({ point, rotation: { x: 0, y: 0, z: 0, w: 1 } });

  test("adds the origin's point to a root unturned", () => {
    const p = read({ root: { x: 1, y: 0.1, z: -2 }, yaw: 0 });
    assert.ok(Math.abs(p.x - 1.3) <= 1e-12);
    assert.ok(Math.abs(p.y - 1.3) <= 1e-12);
    assert.ok(Math.abs(p.z + 1.6) <= 1e-12);
  });

  test("turns the point about the vertical with the heading, keeping its height and distance", () => {
    for (const yaw of [37, 90, -140]) {
      const p = read({ root: { x: 0, y: 0, z: 0 }, yaw });
      assert.ok(Math.abs(p.y - point.y) <= 1e-12);
      assert.ok(Math.abs(Math.hypot(p.x, p.z) - Math.hypot(point.x, point.z)) <= 1e-12);
    }
    const a = read({ root: { x: 0, y: 0, z: 0 }, yaw: 90 });
    const b = read({ root: { x: 0, y: 0, z: 0 }, yaw: -90 });
    // Opposite quarter turns give opposite points in the horizontal plane.
    assert.ok(Math.abs(a.x + b.x) <= 1e-12 && Math.abs(a.z + b.z) <= 1e-12);
  });
});
