import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readSweepFrameChange } from "./readSweepFrameChange";

describe("readSweepFrameChange", () => {
  test("projects a vector's change between two frames on the middle frame's normal", () => {
    // Frames of twelve numbers: origin, x axis, y axis, normal.
    const frames: Float64Array = new Float64Array(36);
    frames.set([1, 1, 1], 0);
    frames.set([0, 0, 1], 12 + 9);
    frames.set([5, -2, 4], 24);
    // Only the z part of (4, -3, 3) lies along the normal.
    assert.equal(readSweepFrameChange(frames, 0, 24, 12, 0), 3);
  });

  test("reads an axis at its offset", () => {
    const frames: Float64Array = new Float64Array(36);
    frames.set([0, 1, 0], 12 + 9);
    frames.set([1, 0, 0], 3);
    frames.set([1, 0.5, 0], 24 + 3);
    assert.equal(readSweepFrameChange(frames, 0, 24, 12, 3), 0.5);
  });
});
