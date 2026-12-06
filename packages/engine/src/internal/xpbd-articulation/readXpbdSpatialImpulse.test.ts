import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readXpbdSpatialImpulse } from "./readXpbdSpatialImpulse";

describe("readXpbdSpatialImpulse", () => {
  test("stacks the moment about the origin over the force", () => {
    // (1, 0, 0) x (0, 2, 0) = (0, 0, 2)
    assert.deepEqual(readXpbdSpatialImpulse({ x: 1, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }), [0, 0, 2, 0, 2, 0]);
  });

  test("gives a force through the origin no moment", () => {
    assert.deepEqual(readXpbdSpatialImpulse({ x: 0, y: 1, z: 0 }, { x: 0, y: -3, z: 0 }).slice(0, 3).map(Math.abs), [0, 0, 0]);
  });
});
