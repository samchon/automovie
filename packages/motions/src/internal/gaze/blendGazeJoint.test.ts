import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { blendGazeJoint } from "./blendGazeJoint";

test("moves each angle the weight's share of the way to its target", () => {
  assert.deepEqual(blendGazeJoint([10, 20, 30], 20, 0, 50, 0.5), [15, 10, 40]);
  assert.deepEqual(blendGazeJoint(undefined, 20, -10, 8, 0.25), [5, -2.5, 2]);
});

test("keeps the joint at weight 0 and reaches the target at weight 1", () => {
  assert.deepEqual(blendGazeJoint([10, 20, 30], 1, 2, 3, 0), [10, 20, 30]);
  assert.deepEqual(blendGazeJoint([10, 20, 30], 1, 2, 3, 1), [1, 2, 3]);
});
