import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { MOTION_TRAJECTORY_DENSE_NODES } from "./MOTION_TRAJECTORY_DENSE_NODES";

describe("MOTION_TRAJECTORY_DENSE_NODES", () => {
  test("merges the step's distinct stage nodes with the two defect nodes in order", () => {
    assert.deepEqual(MOTION_TRAJECTORY_DENSE_NODES, [0, 1 / 5, 3 / 10, 4 / 5, 0.86, 8 / 9, 0.93, 1]);
  });
});
