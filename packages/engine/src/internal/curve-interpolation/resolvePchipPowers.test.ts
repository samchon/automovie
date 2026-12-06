import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { resolvePchipPowers } from "./resolvePchipPowers";

describe("resolvePchipPowers", () => {
  it("recovers the cubic whose endpoint values and slopes it is given", () => {
    // x^3 on [0, 2]: value 0, secant 4, slopes 0 and 12.
    assert.deepEqual(resolvePchipPowers(2, 4, 0, 0, 12), [1, 0, 0, 0]);
    // x^2 on [1, 3] in the local offset: 1 + 2 o + o^2.
    assert.deepEqual(resolvePchipPowers(2, 4, 1, 2, 6), [0, 1, 2, 1]);
  });

  it("gives a line no curvature", () => {
    assert.deepEqual(resolvePchipPowers(3, 0.5, 7, 0.5, 0.5), [0, 0, 0.5, 7]);
  });

  it("refuses a narrow segment whose powers overflow", () => {
    assert.throws(
      () => resolvePchipPowers(1e-300, 1, 0, 0, 0),
      /Spline power coefficients must be finite/,
    );
  });
});
