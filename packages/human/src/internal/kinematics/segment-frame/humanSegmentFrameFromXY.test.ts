import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameFromXY } from "./humanSegmentFrameFromXY";

describe("humanSegmentFrameFromXY", () => {
  test("keeps X exact, squares the Y hint to it and completes Z = X x Y", () => {
    // X along +Y; the oblique hint (0, 4, 5) loses its X part and leaves +Z.
    assert.deepEqual(humanSegmentFrameFromXY([2, -1, 4], [0, 3, 0], [0, 4, 5]), {
      origin: [2, -1, 4],
      axes: [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    });
  });

  test("refuses a Y hint along X", () => {
    assert.throws(() => humanSegmentFrameFromXY([0, 0, 0], [1, 0, 0], [-2, 0, 0]), /axis has no direction/);
  });
});
