import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameMatrix } from "./humanSegmentFrameMatrix";

describe("humanSegmentFrameMatrix", () => {
  test("writes each axis as one column", () => {
    assert.deepEqual(
      humanSegmentFrameMatrix({ origin: [9, 9, 9], axes: [[1, 4, 7], [2, 5, 8], [3, 6, 9]] }),
      [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ],
    );
  });
});
