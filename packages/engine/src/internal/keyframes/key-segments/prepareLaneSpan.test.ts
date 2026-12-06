import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { MOTION_KEY_ZERO, makeMotionKeyFraction, toMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import type { ILane } from "./ILane";
import { prepareLaneSpan } from "./prepareLaneSpan";

function lane(values: number[], seconds: number, incoming: number[], outgoing: number[]): ILane {
  return {
    values,
    interpolation: values.map(() => ({ type: "pass" as const })),
    incoming,
    outgoing,
    positions: values.map(toMotionKeyFraction),
    slopes: [toMotionKeyFraction((values[1]! - values[0]!) / seconds)],
  };
}

describe("prepareLaneSpan", () => {
  test("reads the cubic Hermite through its keys with the closed-form midpoint", () => {
    // Over T = 2 s from 0 to 4 with m0 = 1 and m1 = 3: p(½) = 2 + T(m0 - m1)/8 and
    // ṗ(½) = (6Δ/T - m0 - m1)/4.
    const span = prepareLaneSpan(lane([0, 4], 2, [0, 3], [1, 0]), 0, makeMotionKeyFraction(2n), false);
    assert.deepEqual([span.at(0), span.at(1)], [0, 4]);
    assert.ok(Math.abs(span.at(0.5) - 1.5) <= 4 * Number.EPSILON);
    assert.deepEqual([span.speed(0), span.speed(0.5), span.speed(1)], [1, 2, 3]);
    assert.deepEqual(span.position, [toMotionKeyFraction(0), makeMotionKeyFraction(2n, 3n), toMotionKeyFraction(2), toMotionKeyFraction(4)]);
    assert.deepEqual(span.rates, [1, 2, 3].map(toMotionKeyFraction));
  });

  test("reads a stop span's share linearly and scales its 15/8 slope peak", () => {
    const span = prepareLaneSpan(lane([1, 3], 1, [0, 0], [0, 0]), 0, makeMotionKeyFraction(1n), true);
    assert.deepEqual([span.at(0), span.at(0.25), span.at(1)], [1, 1.5, 3]);
    assert.deepEqual([span.speed(0), span.speed(1)], [0, 3.75]);
    assert.deepEqual(span.position, [1, 1, 1, 3, 3, 3].map(toMotionKeyFraction));
    assert.deepEqual(span.rates, [MOTION_KEY_ZERO, MOTION_KEY_ZERO, makeMotionKeyFraction(10n), MOTION_KEY_ZERO, MOTION_KEY_ZERO]);
  });
});
