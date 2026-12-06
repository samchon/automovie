import type { IAutoMovieMotionTrajectory, IAutoMovieSpeedProfile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionTrajectoryPathLeg } from "../geometry/IMotionTrajectoryPathLeg";
import { MotionTrajectoryFailure } from "./MotionTrajectoryFailure";
import { prepareJerkedMotionTrajectory } from "./prepareJerkedMotionTrajectory";

// A rest-to-rest triangle whose acceleration steps 0 → 2 → −2 → 0 m/s².
const TRIANGLE: IAutoMovieSpeedProfile.IProfile = {
  phases: [
    { start: 0, end: 1, from: 0, to: 1, speed: 0, acceleration: 2, anchor: "start", stretch: 0 },
    { start: 1, end: 2, from: 1, to: 2, speed: 2, acceleration: -2, anchor: "start", stretch: 0 },
  ],
  stretches: [],
  start: 0,
  end: 2,
  length: 2,
  peak: 2,
  at: (t: number) =>
    t <= 0
      ? { distance: 0, speed: 0, acceleration: 0 }
      : t <= 1
        ? { distance: t * t, speed: 2 * t, acceleration: 2 }
        : t < 2
          ? { distance: 1 + 2 * (t - 1) - (t - 1) * (t - 1), speed: 4 - 2 * t, acceleration: -2 }
          : { distance: 2, speed: 0, acceleration: 0 },
  when: (distance: number): number => (distance <= 1 ? Math.sqrt(distance) : 2 - Math.sqrt(2 - distance)),
};

// The preparation reads only the jerk cap and the end speeds.
function trajectory(fields: Partial<IAutoMovieMotionTrajectory.ITrajectory>): IAutoMovieMotionTrajectory.ITrajectory {
  return { jerk: 8, ...fields } as IAutoMovieMotionTrajectory.ITrajectory;
}

function leg(pause?: number): IMotionTrajectoryPathLeg {
  return { leg: pause === undefined ? {} : { pause } } as IMotionTrajectoryPathLeg;
}

function refusal(run: () => unknown): MotionTrajectoryFailure["failure"] {
  try {
    run();
  } catch (error) {
    assert.ok(error instanceof MotionTrajectoryFailure);
    return error.failure;
  }
  throw new Error("no refusal");
}

describe("prepareJerkedMotionTrajectory", () => {
  test("smooths over the largest acceleration step divided by the jerk cap", () => {
    // The 4 m/s² step from +2 to −2 at an 8 m/s³ cap ramps for 0.5 s.
    const smoothed = prepareJerkedMotionTrajectory(trajectory({}), TRIANGLE, undefined, [leg(), leg(0.5)]);
    assert.equal(smoothed.window, 0.5);
    assert.equal(smoothed.end, 2.5);
  });

  test("admits marks that end at rest", () => {
    assert.equal(prepareJerkedMotionTrajectory(trajectory({ endSpeed: 3 }), TRIANGLE, [3, 0], []).window, 0.5);
  });

  test("refuses a nonpositive cap, a moving start or end and a pause shorter than the ramp", () => {
    assert.equal(refusal(() => prepareJerkedMotionTrajectory(trajectory({ jerk: 0 }), TRIANGLE, undefined, [])).axis, "trajectory.jerk");
    const start = refusal(() => prepareJerkedMotionTrajectory(trajectory({ startSpeed: 1 }), TRIANGLE, undefined, []));
    assert.equal(start.axis, "trajectory.startSpeed");
    assert.deepEqual(start.feasible, { type: "range", minimum: 0, maximum: 0, unit: "m/s" });
    assert.equal(refusal(() => prepareJerkedMotionTrajectory(trajectory({ endSpeed: 1 }), TRIANGLE, undefined, [])).axis, "trajectory.endSpeed");
    assert.equal(refusal(() => prepareJerkedMotionTrajectory(trajectory({}), TRIANGLE, [3, 1], [])).axis, "trajectory.speeds[1]");
    const pause = refusal(() => prepareJerkedMotionTrajectory(trajectory({}), TRIANGLE, undefined, [leg(), leg(0.25)]));
    assert.equal(pause.axis, "trajectory.legs[1].pause");
    assert.equal(pause.reason, "a 0.25 s pause is shorter than the jerk cap's 0.5 s ramp");
    assert.deepEqual(pause.feasible, { type: "range", minimum: 0.5, maximum: null, unit: "s" });
  });
});
