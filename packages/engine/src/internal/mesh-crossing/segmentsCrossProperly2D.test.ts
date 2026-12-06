import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { segmentsCrossProperly2D } from "./segmentsCrossProperly2D";

describe("segmentsCrossProperly2D", () => {
  test("accepts segments crossing inside both", () => {
    assert.equal(segmentsCrossProperly2D([0, 0], [2, 2], [0, 2], [2, 0]), true);
  });

  test("refuses touching, collinear and apart segments", () => {
    // An endpoint on the other segment.
    assert.equal(segmentsCrossProperly2D([0, 0], [2, 2], [1, 1], [2, 0]), false);
    assert.equal(segmentsCrossProperly2D([0, 0], [2, 0], [1, 0], [3, 0]), false);
    assert.equal(segmentsCrossProperly2D([0, 0], [1, 1], [2, 0], [3, -1]), false);
  });
});
