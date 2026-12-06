import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { blendContactPoints } from "./blendContactPoints";

describe("blendContactPoints", () => {
  it("weights the two points by their shares", () => {
    // Weights 1 and 3: one quarter of a plus three quarters of b.
    assert.deepEqual(blendContactPoints({ x: 4, y: 0, z: 8 }, 1, { x: 0, y: 4, z: 0 }, 3), { x: 1, y: 3, z: 2 });
  });
});
