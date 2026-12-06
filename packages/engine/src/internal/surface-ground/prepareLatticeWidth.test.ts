import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLatticeWidth } from "./prepareLatticeWidth";

describe("prepareLatticeWidth", () => {
  test("reads the represented width of the cell that holds the point", () => {
    const width = prepareLatticeWidth(1, 0.5, 4);
    assert.equal(width(1.75, 1), 0.5);
    // The cell's own bounds are inside it.
    assert.equal(width(1.5, 1), 0.5);
    assert.equal(width(2, 1), 0.5);
  });

  test("reads zero outside the cell, for one sample and for a collapsed cell", () => {
    assert.equal(prepareLatticeWidth(1, 0.5, 4)(0.5, 0), 0);
    assert.equal(prepareLatticeWidth(1, 0.5, 4)(3, 2), 0);
    assert.equal(prepareLatticeWidth(1, 0.5, 1)(1.25, 0), 0);
    // 1e17 + 1 rounds back to 1e17, so the cell has no represented width.
    assert.equal(prepareLatticeWidth(1e17, 1, 4)(1e17, 0), 0);
  });
});
