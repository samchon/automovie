import type { IAutoMovieSpeedProfile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readMotionTrajectoryJerkWindow } from "./readMotionTrajectoryJerkWindow";

function profile(...accelerations: number[]): IAutoMovieSpeedProfile.IProfile {
  return {
    phases: accelerations.map((acceleration, i) => ({ start: i, end: i + 1, from: 0, to: 0, speed: 0, acceleration, anchor: "start" as const, stretch: 0 })),
    stretches: [],
    start: 0,
    end: accelerations.length,
    length: 0,
    peak: 0,
    at: () => ({ distance: 0, speed: 0, acceleration: 0 }),
    when: () => 0,
  };
}

describe("readMotionTrajectoryJerkWindow", () => {
  test("divides the greatest acceleration step, rest included at both ends, by the jerk cap", () => {
    assert.equal(readMotionTrajectoryJerkWindow(profile(1, 0, -1), 2), 0.5);
    assert.equal(readMotionTrajectoryJerkWindow(profile(2, -1), 1), 3);
  });

  test("counts the step back to rest after the last phase", () => {
    assert.equal(readMotionTrajectoryJerkWindow(profile(0.5, 0.5, 4), 2), 2);
  });

  test("needs no window for a profile without acceleration", () => {
    assert.equal(readMotionTrajectoryJerkWindow(profile(0, 0), 1), 0);
  });
});
