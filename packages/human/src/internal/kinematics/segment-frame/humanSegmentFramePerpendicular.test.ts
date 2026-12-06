import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFramePerpendicular } from "./humanSegmentFramePerpendicular";

describe("humanSegmentFramePerpendicular", () => {
  test("removes the part along the unit normal and returns the rest as a unit", () => {
    assert.deepEqual(humanSegmentFramePerpendicular([3, -4, 12], [0, 0, 1]), [3 / 5, -4 / 5, 0]);
  });

  test("refuses a vector along the normal", () => {
    assert.throws(() => humanSegmentFramePerpendicular([0, 0, -4], [0, 0, 1]), /axis has no direction/);
  });
});
