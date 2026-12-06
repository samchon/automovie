import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { subdivisionEdgeSmoothness } from "./subdivisionEdgeSmoothness";

describe("subdivisionEdgeSmoothness", () => {
  test("blends the smooth rule by 1 - sharpness below one and drops it from one on", () => {
    assert.deepEqual([0, 0.25, 0.75, 1, 3].map(subdivisionEdgeSmoothness), [1, 0.75, 0.25, 0, 0]);
  });
});
