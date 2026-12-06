import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareReadPoseFrameBone } from "./prepareReadPoseFrameBone";

describe("prepareReadPoseFrameBone", () => {
  test("reads one slot's local and world rotation and world position as fresh records", () => {
    const read = prepareReadPoseFrameBone(["hips", "head"]);
    const frames = {
      local: Float64Array.of(0, 0, 0, 1, 1, 2, 3, 4),
      rotation: Float64Array.of(0, 0, 0, 1, 5, 6, 7, 8),
      position: Float64Array.of(0, 0, 0, 9, 10, 11),
    };
    const head = read(frames, 1);
    assert.deepEqual(head, {
      bone: "head",
      localRotation: { x: 1, y: 2, z: 3, w: 4 },
      worldRotation: { x: 5, y: 6, z: 7, w: 8 },
      worldPosition: { x: 9, y: 10, z: 11 },
    });
    head.worldPosition.x = -1;
    assert.equal(read(frames, 1).worldPosition.x, 9);
  });
});
