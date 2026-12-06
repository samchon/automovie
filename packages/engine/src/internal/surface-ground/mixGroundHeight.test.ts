import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mixGroundHeight } from "./mixGroundHeight";

describe("mixGroundHeight", () => {
  test("returns the exact endpoint at a fraction of 0 or 1", () => {
    assert.equal(mixGroundHeight(0.1, 0.7, 0), 0.1);
    assert.equal(mixGroundHeight(0.1, 0.7, 1), 0.7);
  });

  test("interpolates linearly between the endpoints", () => {
    assert.equal(mixGroundHeight(2, 6, 0.25), 3);
  });

  test("interpolates scaled endpoints where their difference overflows", () => {
    const max: number = Number.MAX_VALUE;
    // max − (−max) overflows; the midpoint of opposite extremes is 0.
    assert.equal(mixGroundHeight(-max, max, 0.5), 0);
    // −max · 0.25 + max · 0.75 is max / 2 within the rounding of one sum.
    const three: number = mixGroundHeight(-max, max, 0.75);
    assert.ok(Math.abs(three - max / 2) <= (max / 2) * Number.EPSILON, `${three}`);
  });
});
