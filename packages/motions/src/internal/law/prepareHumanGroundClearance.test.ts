import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanGroundClearance } from "./prepareHumanGroundClearance";

describe("prepareHumanGroundClearance", () => {
  test("measures height above a level ground through its position", () => {
    const clearance = prepareHumanGroundClearance({
      position: { x: 3, y: 0.5, z: -2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    assert.equal(clearance({ x: 0, y: 1.25, z: 7 }), 0.75);
    assert.equal(clearance({ x: 9, y: 0.25, z: 0 }), -0.25);
    assert.equal(clearance({ x: -4, y: 0.5, z: 4 }), 0);
  });

  test("measures along the normal of a tilted ground", () => {
    // A quarter turn about +z stands the ground's normal along -x.
    const clearance = prepareHumanGroundClearance({
      position: { x: 1, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    });
    assert.ok(Math.abs(clearance({ x: 0, y: 5, z: 3 }) - 1) < 1e-12);
    assert.ok(Math.abs(clearance({ x: 2, y: -5, z: 0 }) + 1) < 1e-12);
  });
});
