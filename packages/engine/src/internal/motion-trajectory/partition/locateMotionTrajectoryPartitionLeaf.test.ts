import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { locateMotionTrajectoryPartitionLeaf } from "./locateMotionTrajectoryPartitionLeaf";

describe("locateMotionTrajectoryPartitionLeaf", (): void => {
  const leaves = [
    { start: 0, end: 1 },
    { start: 1, end: 3 },
    { start: 3, end: 4 },
  ];

  test("finds the interval that starts at an existing start", (): void => {
    assert.equal(locateMotionTrajectoryPartitionLeaf(leaves, 0), 0);
    assert.equal(locateMotionTrajectoryPartitionLeaf(leaves, 1), 1);
    assert.equal(locateMotionTrajectoryPartitionLeaf(leaves, 3), 2);
  });

  test("returns the insertion index of a new start", (): void => {
    assert.equal(locateMotionTrajectoryPartitionLeaf(leaves, -1), 0);
    assert.equal(locateMotionTrajectoryPartitionLeaf(leaves, 2), 2);
    assert.equal(locateMotionTrajectoryPartitionLeaf(leaves, 5), 3);
    assert.equal(locateMotionTrajectoryPartitionLeaf([], 5), 0);
  });
});
