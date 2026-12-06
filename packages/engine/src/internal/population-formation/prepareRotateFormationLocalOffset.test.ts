import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRotateFormationLocalOffset } from "./prepareRotateFormationLocalOffset";

describe("prepareRotateFormationLocalOffset", () => {
  test("leaves an offset unchanged at zero heading", () => {
    assert.deepEqual(prepareRotateFormationLocalOffset(0)({ x: 1, y: 2, z: 3 }), { x: 1, y: 2, z: 3 });
  });

  test("turns the unit's front and right about +Y by the heading", () => {
    const turn = prepareRotateFormationLocalOffset(90);
    // A positive yaw of 90 degrees carries +Z onto +X and +X onto -Z.
    const front = turn({ x: 0, y: 0, z: 1 });
    const right = turn({ x: 1, y: 0, z: 0 });
    assert.ok(Math.abs(front.x - 1) < 1e-15 && Math.abs(front.z) < 1e-15);
    assert.ok(Math.abs(right.x) < 1e-15 && Math.abs(right.z + 1) < 1e-15);
  });

  test("keeps height and horizontal length at any heading", () => {
    const moved = prepareRotateFormationLocalOffset(37)({ x: 3, y: -2, z: 4 });
    assert.equal(moved.y, -2);
    assert.ok(Math.abs(Math.hypot(moved.x, moved.z) - 5) < 1e-14);
  });
});
