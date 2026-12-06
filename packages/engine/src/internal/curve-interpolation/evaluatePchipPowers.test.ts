import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluatePchipPowers } from "./evaluatePchipPowers";

describe("evaluatePchipPowers", () => {
  // x^3 + 2 x^2 + 3 x + 4 at 2, with its first and second derivatives.
  const c: number[] = [1, 2, 3, 4];

  it("evaluates the value, slope and curvature of the local cubic", () => {
    assert.equal(evaluatePchipPowers(c, 2, 0), 26);
    assert.equal(evaluatePchipPowers(c, 2, 1), 23);
    assert.equal(evaluatePchipPowers(c, 2, 2), 16);
  });

  it("reads the stored value and slope at the segment start", () => {
    assert.equal(evaluatePchipPowers(c, 0, 0), 4);
    assert.equal(evaluatePchipPowers(c, 0, 1), 3);
    assert.equal(evaluatePchipPowers(c, 0, 2), 4);
  });

  it("refuses an evaluation that overflows binary64", () => {
    assert.throws(
      () => evaluatePchipPowers([1e300, 0, 0, 0], 1e10, 0),
      /Spline evaluation must be finite/,
    );
    assert.throws(
      () => evaluatePchipPowers([1e300, 0, 0, 0], 1e10, 2),
      /Spline evaluation must be finite/,
    );
  });
});
