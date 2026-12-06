import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boxDistance2 } from "./boxDistance2";

describe("boxDistance2", () => {
  test("sums the squared gaps of the separated axes in either order", () => {
    const unit = { low: [0, 0, 0], high: [1, 1, 1] };
    // Apart by 2 m along x and 4 m along z; overlapping along y.
    const far = { low: [3, 0, 5], high: [4, 1, 6] };
    assert.equal(boxDistance2(unit, far), 20);
    assert.equal(boxDistance2(far, unit), 20);
  });

  test("reads touching and overlapping boxes as zero", () => {
    const unit = { low: [0, 0, 0], high: [1, 1, 1] };
    assert.equal(boxDistance2(unit, { low: [1, 0.5, -1], high: [2, 2, 0] }), 0);
    assert.equal(boxDistance2(unit, { low: [0.25, 0.25, 0.25], high: [0.5, 0.5, 0.5] }), 0);
  });
});
