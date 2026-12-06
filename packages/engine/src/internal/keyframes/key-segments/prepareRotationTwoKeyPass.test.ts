import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { makeMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import type { IRotationSpan } from "./IRotationSpan";
import { prepareRotationTwoKeyPass } from "./prepareRotationTwoKeyPass";

const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const quarter: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
const uncertified: IRotationSpan = {
  restsAtEnds: false,
  at: (): IAutoMovieQuaternion => identity,
  rate: undefined,
  peak: undefined,
  speedBound: undefined,
};

describe("prepareRotationTwoKeyPass", () => {
  test("certifies the smoothstep angle share: a rate of 6u(1 - u)θ/T peaking at 3θ/2T", () => {
    const span = prepareRotationTwoKeyPass(identity, quarter, makeMotionKeyFraction(1n), uncertified);
    const peak: number = (3 * Math.PI) / 4;
    assert.ok(Math.abs(span.rate!(0.5).y - peak) <= 1e-14);
    assert.ok(Math.abs(span.rate!(0.25).y - 0.75 * peak) <= 1e-14);
    assert.ok(Math.abs(span.peak! - peak) <= 1e-14);
    assert.ok(span.speedBound! >= peak);
    assert.equal(span.restsAtEnds, true);
    assert.equal(span.at, uncertified.at);
  });

  test("rests between equal orientations", () => {
    const span = prepareRotationTwoKeyPass(quarter, quarter, makeMotionKeyFraction(1n), uncertified);
    assert.deepEqual([span.peak, span.speedBound, span.rate!(0.5)], [0, 0, { x: 0, y: 0, z: 0 }]);
  });

  test("leaves a span whose endpoint logs share no chart uncertified", () => {
    const opposite: IAutoMovieQuaternion = { x: 0, y: -Math.SQRT1_2, z: 0, w: -1e-9 };
    assert.equal(prepareRotationTwoKeyPass(identity, opposite, makeMotionKeyFraction(1n), uncertified), uncertified);
  });
});
