import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { makeMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import { prepareRotationStop } from "./prepareRotationStop";

const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const quarter: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

describe("prepareRotationStop", () => {
  test("turns along the short arc by the minimum-jerk share", () => {
    const span = prepareRotationStop(identity, quarter, makeMotionKeyFraction(1n));
    const half = span.at(0.5);
    assert.ok(Math.abs(half.y - Math.sin(Math.PI / 8)) <= 1e-15);
    assert.ok(Math.abs(half.w - Math.cos(Math.PI / 8)) <= 1e-15);
    assert.equal(span.restsAtEnds, true);
  });

  test("peaks at 15θ/8T about the turn axis, rests at its ends and bounds its rate", () => {
    const span = prepareRotationStop(identity, quarter, makeMotionKeyFraction(2n));
    const peak: number = (15 * Math.PI) / 32;
    const rate = span.rate!(0.5);
    assert.ok(Math.abs(rate.y - peak) <= 1e-14 && rate.x === 0 && rate.z === 0);
    assert.ok(Math.abs(span.peak! - peak) <= 1e-14);
    assert.deepEqual(span.rate!(0), { x: 0, y: 0, z: 0 });
    assert.ok(span.speedBound! >= peak);
  });

  test("rests with zero rate between equal orientations", () => {
    const span = prepareRotationStop(quarter, quarter, makeMotionKeyFraction(1n));
    assert.deepEqual([span.peak, span.speedBound, span.rate!(0.5)], [0, 0, { x: 0, y: 0, z: 0 }]);
  });
});
