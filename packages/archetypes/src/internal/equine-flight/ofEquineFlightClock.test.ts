import type { IQuadrupedStridePlanPlan } from "../quadruped-gait/IQuadrupedStridePlanPlan";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineJumpFlight } from "./IEquineJumpFlight";
import { ofEquineFlightClock } from "./ofEquineFlightClock";

/** A stride plan whose film second is a quarter of a second per phase, offset by 1 s. */
const STRIDES: IQuadrupedStridePlanPlan = {
  total: 8,
  strideOf: () => {
    throw new Error("unused");
  },
  phaseAt: (t: number): number => 4 * (t - 1),
  secondsAt: (phase: number): number => 1 + phase / 4,
  landing: () => 0,
  latest: () => 0,
};

const FLIGHT: IEquineJumpFlight = {
  moved: [],
  hold: { start: 2.1, duration: 0.3 },
  phase: 4.5,
  push: 4,
  takeoff: 4.25,
  landing: 4.75,
  absorb: 5.25,
  approach: 3,
  recovery: 6,
};

describe("ofEquineFlightClock", (): void => {
  test("reads no events, cues or pitch without a jump", (): void => {
    assert.deepEqual(ofEquineFlightClock(undefined, STRIDES, { x: 0, y: 1, z: 0 }), {
      push: 0,
      takeoff: 0,
      landing: 0,
      absorb: 0,
      instants: [],
    });
  });

  test("places the jump's events and cues on the assembled film clock", (): void => {
    const clock = ofEquineFlightClock(FLIGHT, STRIDES, { x: 0, y: 1.2, z: 0.1 });
    assert.deepEqual(
      [clock.push, clock.takeoff, clock.landing, clock.absorb],
      [2, 2.0625, 2.1875, 2.3125],
    );
    assert.deepEqual(clock.instants, [
      { time: 1.75, label: "jumpApproach" },
      { time: 2.0625, label: "jumpTakeoff" },
      { time: 2.1875, label: "jumpLanding" },
      { time: 2.5, label: "jumpRecovery" },
    ]);
  });
});
