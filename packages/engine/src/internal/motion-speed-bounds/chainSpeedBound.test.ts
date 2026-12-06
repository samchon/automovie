import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { chainSpeedBound } from "./chainSpeedBound";

describe("chainSpeedBound", () => {
  it("sums the root speed and each rate times its lever, rounded upward once", () => {
    assert.equal(chainSpeedBound(1, [0.5], [2]), 2);
    assert.equal(chainSpeedBound(1, [2 ** -53], [1]), 1 + Number.EPSILON);
    assert.equal(chainSpeedBound(1, [], []), 1);
    assert.equal(chainSpeedBound(0, [3, 0.25], [2, 4]), 7);
  });

  it("refuses mismatched rows, negative or infinite terms and an overflowing sum", () => {
    assert.equal(chainSpeedBound(1, [0.5], []), undefined);
    assert.equal(chainSpeedBound(1, [-0.5], [2]), undefined);
    assert.equal(chainSpeedBound(-1, [], []), undefined);
    assert.equal(chainSpeedBound(Infinity, [], []), undefined);
    assert.equal(chainSpeedBound(1, [1], [Infinity]), undefined);
    assert.equal(chainSpeedBound(Number.MAX_VALUE, [Number.MAX_VALUE], [2]), undefined);
  });
});
