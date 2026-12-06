import type { IAutoMovieJointConstraint, IAutoMovieSwingTwistBasis } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingTwistReachBound } from "./prepareSwingTwistReachBound";
import { SWING_TWIST_REACH_MARGIN as M } from "./SWING_TWIST_REACH_MARGIN";

// Twist +z, flexion +x, abduction +y; across = (f x u) . a = (x x z) . y = -1.
const BASIS: IAutoMovieSwingTwistBasis.IBasis = {
  u: { x: 0, y: 0, z: 1 },
  f: { x: 1, y: 0, z: 0 },
  a: { x: 0, y: 1, z: 0 },
  e1: { x: 1, y: 0, z: 0 },
  e2: { x: 0, y: 1, z: 0 },
};
const RANGE: IAutoMovieJointConstraint = {
  flexion: { min: -30, max: 30 },
  abduction: { min: -90, max: 90 },
  twist: null,
};

function near(actual: number | null, expected: number): void {
  assert.ok(actual !== null && Math.abs(actual - expected) <= 1e-9, `expected ${expected}, received ${actual}`);
}

describe("prepareSwingTwistReachBound", () => {
  test("bounds the circle through the abduction plane by the abduction range", () => {
    // Toward +x the flexion reads 0 and the swing is the abduction: 90 degrees,
    // widened by the margin of the abduction interval and of its longitude.
    const bound = prepareSwingTwistReachBound(RANGE, undefined, BASIS, -1, 5)!(1, 0);
    near(bound.most, 90 + 2 * M);
    assert.equal(bound.cell, 90);
    near(bound.low, 0);
    near(bound.high, 90 + 2 * M);
  });

  test("reports no interval on the circle through the abduction axis", () => {
    // Toward +y the longitude's coefficient vanishes: the bound keeps the
    // latitude's mirror up to half a turn and places no interval.
    assert.deepEqual(prepareSwingTwistReachBound(RANGE, undefined, BASIS, -1, 5)!(0, 1), { most: 180, cell: 175, low: null, high: null });
  });

  test("refuses an absent interval and a basis off the chart's premises", () => {
    assert.equal(prepareSwingTwistReachBound({ ...RANGE, abduction: null }, undefined, BASIS, -1, 5), null);
    assert.equal(prepareSwingTwistReachBound({ ...RANGE, flexion: null }, undefined, BASIS, -1, 5), null);
    assert.equal(prepareSwingTwistReachBound(RANGE, undefined, { ...BASIS, f: { x: 2, y: 0, z: 0 } }, -1, 5), null);
    assert.equal(prepareSwingTwistReachBound(RANGE, undefined, { ...BASIS, a: { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 } }, -1, 5), null);
    assert.equal(prepareSwingTwistReachBound(RANGE, undefined, BASIS, -0.5, 5), null);
  });
});
