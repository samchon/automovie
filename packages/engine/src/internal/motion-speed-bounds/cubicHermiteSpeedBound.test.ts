import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { cubicHermiteSpeedBound } from "./cubicHermiteSpeedBound";

describe("cubicHermiteSpeedBound", () => {
  it("is exact for uniform motion whose end velocities match the chord", () => {
    // From 0 to 2 in 2 s at 1 m/s: controls 0, 2/3, 4/3, 2.
    assert.ok(Math.abs(cubicHermiteSpeedBound([0], [1], [2], [1], 2) - 1) <= 1e-15);
  });

  it("bounds the peak speed of a rest-to-rest segment, which is 1.5 times the mean", () => {
    // Controls 0, 0, 1, 1 over 1 s: legs 0, 1, 0, so the bound is 3.
    assert.equal(cubicHermiteSpeedBound([0], [0], [1], [0], 1), 3);
    assert.ok(1.5 <= cubicHermiteSpeedBound([0], [0], [1], [0], 1));
  });
});
