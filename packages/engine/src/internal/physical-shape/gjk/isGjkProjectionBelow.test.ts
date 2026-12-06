import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { isGjkProjectionBelow } from "./isGjkProjectionBelow";

describe("isGjkProjectionBelow", () => {
  it("discards a projection well below the maximum", () => {
    assert.equal(isGjkProjectionBelow(0.25, 0.25, 0.5, 1, 2), true);
  });

  it("keeps a projection within 16 u of its absolute-product magnitude", () => {
    // Magnitude 1: the allowance is 16 ε.
    assert.equal(isGjkProjectionBelow(0.25, 0.25, 0.5, 1, 1 + 8 * Number.EPSILON), false);
    assert.equal(isGjkProjectionBelow(0.25, 0.25, 0.5, 1, 1 + 32 * Number.EPSILON), true);
  });

  it("keeps a projection whose magnitude lies outside the admitted range", () => {
    assert.equal(isGjkProjectionBelow(2 ** -451, 0, 0, 0, 1), false);
    assert.equal(isGjkProjectionBelow(2 ** 451, 0, 0, 0, Infinity), false);
  });
});
