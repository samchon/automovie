import type { IAutoMovieMotionTrajectoryPartition } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionTrajectoryPartitionEnd } from "./prepareMotionTrajectoryPartitionEnd";

describe("prepareMotionTrajectoryPartitionEnd", (): void => {
  test("adopts a new proposal as the end and replays it afterwards", (): void => {
    const partition: IAutoMovieMotionTrajectoryPartition.IPartition = { start: 0, end: 2, leaves: [] };
    const end = prepareMotionTrajectoryPartitionEnd(partition);
    assert.equal(end(0, 0.5), 0.5);
    assert.equal(end(0, 1.5), 0.5);
    assert.deepEqual(partition.leaves, [{ start: 0, end: 0.5 }]);
  });

  test("inserts intervals in start order", (): void => {
    const partition: IAutoMovieMotionTrajectoryPartition.IPartition = { start: 0, end: 2, leaves: [] };
    const end = prepareMotionTrajectoryPartitionEnd(partition);
    assert.equal(end(1, 2), 2);
    assert.equal(end(0, 1), 1);
    assert.deepEqual(partition.leaves, [
      { start: 0, end: 1 },
      { start: 1, end: 2 },
    ]);
  });

  test("refuses a query outside the span or without forward length", (): void => {
    const end = prepareMotionTrajectoryPartitionEnd({ start: 0, end: 2, leaves: [] });
    assert.throws((): unknown => end(-0.5, 1));
    assert.throws((): unknown => end(1, 1));
    assert.throws((): unknown => end(1, 2.5));
  });
});
