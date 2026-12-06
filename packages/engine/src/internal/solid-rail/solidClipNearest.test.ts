import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidClipNearest } from "./solidClipNearest";

describe("solidClipNearest", () => {
  test("projects onto the segment and clamps to its ends", () => {
    assert.deepEqual(solidClipNearest([0, 0], [2, 0], [0.5, 3]), [0.5, 0]);
    assert.deepEqual(solidClipNearest([0, 0], [2, 0], [5, 1]), [2, 0]);
    assert.deepEqual(solidClipNearest([0, 0], [2, 0], [-1, 1]), [0, 0]);
    assert.deepEqual(solidClipNearest([0, 0, 0, 0], [0, 0, 4, 4], [0, 0, 1, 3]), [0, 0, 2, 2]);
  });

  test("returns the start of a degenerate segment", () => {
    assert.deepEqual(solidClipNearest([1, 2, 3], [1, 2, 3], [9, 9, 9]), [1, 2, 3]);
  });
});
