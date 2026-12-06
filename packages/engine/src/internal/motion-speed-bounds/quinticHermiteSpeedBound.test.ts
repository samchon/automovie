import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { quinticHermiteSpeedBound } from "./quinticHermiteSpeedBound";

describe("quinticHermiteSpeedBound", () => {
  it("is exact for uniform motion with no acceleration", () => {
    // From 0 to 5 in 5 s at 1 m/s: controls 0, 1, 2, 3, 4, 5.
    assert.ok(Math.abs(quinticHermiteSpeedBound([0], [1], [0], [5], [1], [0], 5) - 1) <= 1e-15);
  });

  it("bounds the minimum-jerk peak speed 1.875 by its largest control leg", () => {
    // Rest to rest over 1 s: controls 0, 0, 0, 1, 1, 1, so the bound is 5.
    const bound: number = quinticHermiteSpeedBound([0], [0], [0], [1], [0], [0], 1);
    assert.equal(bound, 5);
    assert.ok(1.875 <= bound);
  });
});
