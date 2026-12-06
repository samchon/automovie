import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { segmentIndices } from "./segmentIndices";

const segment = (bone: "hips" | "spine" | "chest") => ({
  bone,
  mass: 1,
  point: { x: 0, y: 0, z: 0 },
  inertia: { x: 0, y: 0, z: 0 },
  axes: { x: 0, y: 0, z: 0, w: 1 },
});

describe("segmentIndices", (): void => {
  test("reads each segment's canonical bone index in the model's order", (): void => {
    // BONE_NAMES: hips 0, spine 1, chest 2.
    assert.deepEqual(segmentIndices({ mass: 3, segments: [segment("chest"), segment("hips"), segment("spine")] }), [2, 0, 1]);
  });
});
