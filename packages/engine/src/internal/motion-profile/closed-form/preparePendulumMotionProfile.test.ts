import type { IAutoMovieMotionProfile, IAutoMovieMotionProfilePendulum } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { STANDARD_GRAVITY } from "../../physical-gravity/STANDARD_GRAVITY";
import { preparePendulumMotionProfile } from "./preparePendulumMotionProfile";

describe("preparePendulumMotionProfile", () => {
  const profile: IAutoMovieMotionProfilePendulum = {
    type: "pendulum",
    release: 100,
    start: 1,
    pendulum: { mass: 1, arm: 1, moment: 1, rest: 10 },
  };
  const plan = preparePendulumMotionProfile(profile);

  test("reads the period 4 K(m) / ω, with K(1/2) for a quarter-turn release", () => {
    assert.ok(Math.abs(plan.period - (4 * 1.8540746773013719) / Math.sqrt(STANDARD_GRAVITY)) < 1e-13);
    assert.equal(plan.end, Infinity);
  });

  test("holds the release before the start and swings in degrees about the hanging rest", () => {
    assert.deepEqual(plan.at(0), { value: 100, rate: 0, acceleration: 0 });
    const released: IAutoMovieMotionProfile.IState = plan.at(1);
    assert.ok(Math.abs(released.value - 100) < 1e-12);
    // The gravity torque at a quarter turn: -ω^2 sin(90°), in degrees.
    assert.ok(Math.abs(released.acceleration + (STANDARD_GRAVITY * 180) / Math.PI) < 1e-10);
    assert.ok(Math.abs(plan.at(1 + plan.period / 2).value + 80) < 1e-10);
  });
});
