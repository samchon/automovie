import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionTrajectoryTimedMix } from "./prepareMotionTrajectoryTimedMix";

describe("prepareMotionTrajectoryTimedMix", () => {
  test("adds each point and tangent scaled by its coefficient", () => {
    const mix = prepareMotionTrajectoryTimedMix(
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 2, z: 0 },
      { x: 0, y: 0, z: 4 },
      { x: 8, y: 8, z: 8 },
    );
    assert.deepEqual(mix(1, 0, 0, 0), { x: 1, y: 0, z: 0 });
    assert.deepEqual(mix(2, 0.5, 0.25, 0.125), { x: 3, y: 2, z: 2 });
    assert.deepEqual(mix(0, 0, 0, 0), { x: 0, y: 0, z: 0 });
  });
});
