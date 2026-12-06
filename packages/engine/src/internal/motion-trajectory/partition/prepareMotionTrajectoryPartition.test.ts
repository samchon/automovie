import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionTrajectoryPartition } from "./prepareMotionTrajectoryPartition";

describe("prepareMotionTrajectoryPartition", (): void => {
  test("owns the forward span with no interval yet", (): void => {
    assert.deepEqual(prepareMotionTrajectoryPartition(-1, 2.5), { start: -1, end: 2.5, leaves: [] });
  });

  test("refuses an empty or backward span", (): void => {
    assert.throws((): unknown => prepareMotionTrajectoryPartition(1, 1));
    assert.throws((): unknown => prepareMotionTrajectoryPartition(2, 1));
  });
});
