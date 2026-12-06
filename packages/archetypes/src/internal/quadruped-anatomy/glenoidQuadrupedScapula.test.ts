import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { glenoidQuadrupedScapula } from "./glenoidQuadrupedScapula";

describe("glenoidQuadrupedScapula", (): void => {
  const joint = { pivot: { x: 0.2, y: 1, z: 0.5 }, glenoid: { x: 0.2, y: 0, z: 0.5 } };

  test("turns the joint right-handed about +X through the pivot", (): void => {
    // A quarter turn about +X takes the downward offset (0, -1, 0) to (0, 0, -1).
    const moved = glenoidQuadrupedScapula(joint, Math.PI / 2);
    assert.equal(moved.x, 0.2);
    assert.ok(Math.abs(moved.y - 1) < 1e-15);
    assert.ok(Math.abs(moved.z + 0.5) < 1e-15);
    assert.deepEqual(glenoidQuadrupedScapula(joint, 0), joint.glenoid);
  });

  test("keeps the joint's distance from the pivot and composes turns", (): void => {
    const once = glenoidQuadrupedScapula(joint, 0.3);
    const twice = glenoidQuadrupedScapula({ pivot: joint.pivot, glenoid: once }, 0.2);
    const direct = glenoidQuadrupedScapula(joint, 0.5);
    assert.ok(Math.abs(Math.hypot(once.y - 1, once.z - 0.5) - 1) < 1e-15);
    assert.ok(Math.abs(twice.y - direct.y) < 1e-15 && Math.abs(twice.z - direct.z) < 1e-15);
  });
});
