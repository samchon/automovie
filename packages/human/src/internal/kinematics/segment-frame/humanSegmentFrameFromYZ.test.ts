import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameFromYZ } from "./humanSegmentFrameFromYZ";

describe("humanSegmentFrameFromYZ", () => {
  test("keeps Y exact, squares the Z hint to it and completes X = Y x Z", () => {
    // Y along +Z; the oblique hint (5, 0, 4) loses its Y part and leaves +X.
    assert.deepEqual(humanSegmentFrameFromYZ([2, -1, 4], [0, 0, 3], [5, 0, 4]), {
      origin: [2, -1, 4],
      axes: [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    });
  });

  test("refuses a Z hint along Y", () => {
    assert.throws(() => humanSegmentFrameFromYZ([0, 0, 0], [0, 1, 0], [0, -1, 0]), /axis has no direction/);
  });
});
