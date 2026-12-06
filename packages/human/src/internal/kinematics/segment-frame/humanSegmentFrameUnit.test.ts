import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameUnit } from "./humanSegmentFrameUnit";

describe("humanSegmentFrameUnit", () => {
  test("divides the vector by its length", () => {
    assert.deepEqual(humanSegmentFrameUnit([3, -4, 12]), [3 / 13, -4 / 13, 12 / 13]);
  });

  test("refuses the zero vector", () => {
    assert.throws(() => humanSegmentFrameUnit([0, 0, 0]), /A segment axis has no direction/);
  });
});
