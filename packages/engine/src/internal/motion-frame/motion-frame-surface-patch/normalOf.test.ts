import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { normalOf } from "./normalOf";

describe("normalOf", () => {
  test("reads the frame's local +Y in world axes", () => {
    const identity = normalOf({ position: { x: 4, y: 5, z: 6 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
    assert.ok(Math.abs(identity.y - 1) < 1e-15 && Math.abs(identity.x) + Math.abs(identity.z) < 1e-15);
    // A quarter turn about +X carries +Y to +Z.
    const tilted = normalOf({ position: { x: 0, y: 0, z: 0 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } });
    assert.ok(Math.abs(tilted.z - 1) < 1e-15 && Math.abs(tilted.x) + Math.abs(tilted.y) < 1e-15);
  });
});
