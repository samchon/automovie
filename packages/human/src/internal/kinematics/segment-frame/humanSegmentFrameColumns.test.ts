import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameColumns } from "./humanSegmentFrameColumns";

describe("humanSegmentFrameColumns", () => {
  test("reads each axis from one column of the matrix", () => {
    assert.deepEqual(
      humanSegmentFrameColumns([1, 2, 3], [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ]),
      { origin: [1, 2, 3], axes: [[1, 4, 7], [2, 5, 8], [3, 6, 9]] },
    );
  });
});
