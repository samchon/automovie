import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { straddles } from "./straddles";

describe("straddles", () => {
  test("holds only for values strictly on opposite sides beyond the planar epsilon", () => {
    assert.equal(straddles(1, -1), true);
    assert.equal(straddles(-3, 2), true);
    assert.equal(straddles(1, 2), false);
    assert.equal(straddles(0, -1), false);
    // 1e-12 is the planar epsilon; a value at it counts as on the line.
    assert.equal(straddles(1e-12, -1), false);
    assert.equal(straddles(2e-12, -1), true);
  });
});
