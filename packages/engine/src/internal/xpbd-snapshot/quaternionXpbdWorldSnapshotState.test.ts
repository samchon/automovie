import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { quaternionXpbdWorldSnapshotState } from "./quaternionXpbdWorldSnapshotState";

describe("quaternionXpbdWorldSnapshotState", () => {
  test("writes a quaternion as an x, y, z, w tuple", () => {
    assert.deepEqual(quaternionXpbdWorldSnapshotState({ x: 0.1, y: -0.2, z: 0.3, w: 0.9 }), [0.1, -0.2, 0.3, 0.9]);
  });
});
