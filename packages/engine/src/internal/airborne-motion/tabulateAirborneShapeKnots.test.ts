import type { IPosedBody } from "../body-momentum/IPosedBody";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { maximumAirborneShapeTurn } from "./maximumAirborneShapeTurn";
import { tabulateAirborneShapeKnots } from "./tabulateAirborneShapeKnots";

function spinningBody(rateRadPerSec: number): (t: number) => IPosedBody {
  return (t: number): IPosedBody => {
    const half = (rateRadPerSec * t) / 2;
    return {
      centre: { x: 0, y: 0, z: 0 },
      parts: [
        {
          mass: 1,
          centerOfMass: { x: Math.cos(rateRadPerSec * t), y: Math.sin(rateRadPerSec * t), z: 0 },
          inertia: { x: 1, y: 1, z: 1 },
          inertiaRotation: { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) },
        },
      ],
    };
  };
}

describe("tabulateAirborneShapeKnots", (): void => {
  test("subdivides intervals >= 4 until every adjacent knot pair satisfies the turn bound", (): void => {
    // Spinning at 4 rad/s over [0, 1] turns 1 rad per uniform quarter-second interval;
    // setting turn = 0.4 rad forces adaptive subdivision so every consecutive pair <= 0.4 rad.
    const read = spinningBody(4);
    const { times, knots } = tabulateAirborneShapeKnots(
      { start: 0, end: 1, intervals: 4, turn: 0.4 },
      64,
      read,
    );
    assert.ok(times.length > 5);
    assert.equal(times.length, knots.length);
    assert.equal(times[0], 0);
    assert.equal(times[times.length - 1], 1);
    for (let i = 1; i < knots.length; ++i) {
      assert.ok(times[i]! > times[i - 1]!);
      assert.ok(maximumAirborneShapeTurn(knots[i - 1]!, knots[i]!) <= 0.4);
    }
  });

  test("skips refinement below 4 uniform intervals and throws when maxKnots is exceeded", (): void => {
    const read = spinningBody(4);
    const unrefined = tabulateAirborneShapeKnots(
      { start: 0, end: 1, intervals: 2, turn: 0.1 },
      64,
      read,
    );
    assert.deepEqual(unrefined.times, [0, 0.5, 1]);

    assert.throws(
      (): unknown =>
        tabulateAirborneShapeKnots({ start: 0, end: 1, intervals: 4, turn: 0.1 }, 6, read),
      /turn bound needs too many knots/,
    );
  });
});
