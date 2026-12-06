import type { IAutoMovieMotionTrajectoryPartition } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionTrajectoryPartition } from "./prepareMotionTrajectoryPartition";
import { prepareMotionTrajectoryPartitionEnd } from "./prepareMotionTrajectoryPartitionEnd";
import { prepareMotionTrajectoryPartitionSplit } from "./prepareMotionTrajectoryPartitionSplit";

describe("prepareMotionTrajectoryPartitionSplit", () => {
  test("replays all retained exact ends after shrinking a rejected proposal", (): void => {
    const partition: IAutoMovieMotionTrajectoryPartition.IPartition =
      prepareMotionTrajectoryPartition(0, 2);
    const end = prepareMotionTrajectoryPartitionEnd(partition);
    const split = prepareMotionTrajectoryPartitionSplit(partition);

    assert.equal(end(0, 1), 1);
    assert.equal(split(0, 0.3), true);
    assert.deepEqual(partition.leaves, [
      { start: 0, end: 0.25 },
      { start: 0.25, end: 0.5 },
      { start: 0.5, end: 1 },
    ]);
    assert.equal(end(0, 1.7), 0.25);
    assert.equal(end(0.25, 1.7), 0.5);
    assert.equal(end(0.5, 1.7), 1);
    assert.equal(split(0.1, 0.03), false);
  });
});
