import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tensionSegmentRise } from "./tensionSegmentRise";

describe("tensionSegmentRise", () => {
  const ys: number[] = [0, 3, 1];

  test("reads the absolute value step of an open profile's segments", () => {
    assert.equal(tensionSegmentRise(ys, 3, 2, 0, 0), 3);
    assert.equal(tensionSegmentRise(ys, 3, 2, 0, 1), 2);
  });

  test("is 0 beyond an open profile's ends", () => {
    assert.equal(tensionSegmentRise(ys, 3, 2, 0, -1), 0);
    assert.equal(tensionSegmentRise(ys, 3, 2, 0, 2), 0);
  });

  test("wraps a periodic profile's segment index both ways", () => {
    // Segment 2 runs from the last value 1 back to the first value 0.
    assert.equal(tensionSegmentRise(ys, 3, 3, 4, 2), 1);
    assert.equal(tensionSegmentRise(ys, 3, 3, 4, -1), 1);
    assert.equal(tensionSegmentRise(ys, 3, 3, 4, 4), 2);
  });
});
