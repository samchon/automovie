import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boxGap2 } from "./boxGap2";

describe("boxGap2", () => {
  test("sums the squared separations on each axis and is zero for touching or overlapping boxes", () => {
    assert.equal(boxGap2([0, 0, 0], [1, 1, 1], [4, 5, 1], [6, 6, 2]), 3 * 3 + 4 * 4);
    assert.equal(boxGap2([4, 5, 1], [6, 6, 2], [0, 0, 0], [1, 1, 1]), 25);
    assert.equal(boxGap2([0, 0, 0], [1, 1, 1], [1, 0, 0], [2, 1, 1]), 0);
    assert.equal(boxGap2([0, 0, 0], [2, 2, 2], [1, 1, 1], [3, 3, 3]), 0);
    // A point against a box.
    assert.equal(boxGap2([0, 0, -2], [0, 0, -2], [0, 0, 0], [1, 1, 1]), 4);
  });
});
