import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameFromYX } from "./humanSegmentFrameFromYX";

describe("humanSegmentFrameFromYX", () => {
  test("keeps Y exact, squares the X hint to it and completes Z = X x Y", () => {
    // Y along +Z; the oblique hint (0, 5, 4) loses its Y part and leaves +Y.
    assert.deepEqual(humanSegmentFrameFromYX([2, -1, 4], [0, 0, 3], [0, 5, 4]), {
      origin: [2, -1, 4],
      axes: [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    });
  });

  test("refuses an X hint along Y", () => {
    assert.throws(() => humanSegmentFrameFromYX([0, 0, 0], [0, 1, 0], [0, 3, 0]), /axis has no direction/);
  });
});
