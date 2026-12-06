import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameTranspose } from "./humanSegmentFrameTranspose";

describe("humanSegmentFrameTranspose", () => {
  test("swaps rows and columns", () => {
    assert.deepEqual(
      humanSegmentFrameTranspose([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ]),
      [
        [1, 4, 7],
        [2, 5, 8],
        [3, 6, 9],
      ],
    );
  });
});
