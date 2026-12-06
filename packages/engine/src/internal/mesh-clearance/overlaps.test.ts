import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { overlaps } from "./overlaps";

describe("overlaps", () => {
  test("keeps overlapping and touching boxes and rejects a gap on either axis", () => {
    assert.equal(overlaps([0, 0, 2, 2], [1, 1, 3, 3]), true);
    assert.equal(overlaps([0, 0, 2, 2], [2, 2, 3, 3]), true);
    assert.equal(overlaps([0, 0, 2, 2], [2.5, 0, 3, 2]), false);
    assert.equal(overlaps([0, 0, 2, 2], [0, -3, 2, -0.5]), false);
    assert.equal(overlaps([0, 0, 2, 2], [-1, -1, 5, 5]), true);
  });
});
