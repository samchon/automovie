import type { IAutoMovieSpeedProfile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionSpeedArrival } from "./prepareMotionSpeedArrival";

function phase(overrides: Partial<IAutoMovieSpeedProfile.IPhase>): IAutoMovieSpeedProfile.IPhase {
  return { start: 1, end: 4, from: 2, to: 10, speed: 3, acceleration: 0, anchor: "start", stretch: 0, ...overrides };
}

describe("prepareMotionSpeedArrival", () => {
  test("arrives at once on an empty phase", () => {
    assert.equal(prepareMotionSpeedArrival(phase({ to: 2 }))(2), 1);
  });

  test("inverts a start-anchored phase's distance from its start", () => {
    // d(t) = 2 + 3 (t - 1) + (t - 1)^2 reaches 6 at t = 2.
    assert.equal(prepareMotionSpeedArrival(phase({ acceleration: 2 }))(6), 2);
    assert.equal(prepareMotionSpeedArrival(phase({ acceleration: 2 }))(2), 1);
    // Constant speed: 3 m/s from 2 m.
    assert.equal(prepareMotionSpeedArrival(phase({}))(6), 1 + 4 / 3);
    // From rest: d(t) = 2 + (t - 1)^2 reaches 6 at t = 3.
    assert.equal(prepareMotionSpeedArrival(phase({ speed: 0, acceleration: 2 }))(6), 3);
  });

  test("inverts an end-anchored phase's distance back from its end", () => {
    // Ending at 1 m/s after slowing at 2 m/s^2: one second before the end lies 2 m short.
    const slowing = prepareMotionSpeedArrival(phase({ anchor: "end", speed: 1, acceleration: -2 }));
    assert.equal(slowing(8), 3);
    assert.equal(slowing(10), 4);
    // Ending at rest: 4 m short is two seconds before the end.
    assert.equal(prepareMotionSpeedArrival(phase({ anchor: "end", speed: 0, acceleration: -2 }))(6), 2);
  });
});
