import type { IQuadrupedStridePlanPlan } from "../quadruped-gait/IQuadrupedStridePlanPlan";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineJumpCandidate } from "./IEquineJumpCandidate";
import { flownEquineJump } from "./flownEquineJump";

/** A stride plan whose phase runs at two strides a second. */
const STRIDES: IQuadrupedStridePlanPlan = {
  total: 8,
  strideOf: () => {
    throw new Error("unused");
  },
  phaseAt: (t: number): number => 2 * t,
  secondsAt: (phase: number): number => phase / 2,
  landing: () => 0,
  latest: () => 0,
};

const CANDIDATE: IEquineJumpCandidate = {
  moved: [{ limb: "leftHind", index: 4, phase: 4.25 }],
  push: 4.25,
  takeoff: 4.5,
  hold: 4.625,
  landing: 4.75,
  absorb: 5,
  approach: 3.5,
  recovery: 6.5,
};

describe("flownEquineJump", (): void => {
  test("holds the clock in the flight for the seconds beyond the unheld ones", (): void => {
    const flight = flownEquineJump(STRIDES, CANDIDATE, 0.5);
    // Unheld: (4.75 - 4.5) / 2 = 0.125 s, so the hold adds 0.375 s at the held phase's 2.3125 s.
    assert.deepEqual(flight.hold, { start: 2.3125, duration: 0.375 });
    assert.equal(flight.stretch, undefined);
    assert.equal(flight.phase, 4.625);
    assert.equal(flight.moved, CANDIDATE.moved);
    assert.deepEqual(
      [flight.push, flight.takeoff, flight.landing, flight.absorb, flight.approach, flight.recovery],
      [4.25, 4.5, 4.75, 5, 3.5, 6.5],
    );
  });

  test("moves the hold by the approach's shift and spreads that shift before the push-off", (): void => {
    const flight = flownEquineJump(STRIDES, CANDIDATE, 0.5, -0.25, 1.5);
    assert.deepEqual(flight.hold, { start: 2.0625, duration: 0.375 });
    // The push-off is at 2.125 s; the stretch runs over the 1.5 s before it.
    assert.deepEqual(flight.stretch, { start: 0.625, duration: -0.25, over: 1.5 });
  });

  test("shortens a flight below the unheld one with a negative hold", (): void => {
    assert.equal(flownEquineJump(STRIDES, CANDIDATE, 0.0625).hold.duration, -0.0625);
  });
});
