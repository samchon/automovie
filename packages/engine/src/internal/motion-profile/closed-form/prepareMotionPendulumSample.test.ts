import type { IAutoMovieMotionProfile, IAutoMovieMotionProfilePendulum } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IPreparedMotionPendulum } from "./IPreparedMotionPendulum";
import { prepareMotionPendulum } from "./prepareMotionPendulum";
import { prepareMotionPendulumSample } from "./prepareMotionPendulumSample";

function prepared(release: number): IPreparedMotionPendulum {
  const profile: IAutoMovieMotionProfilePendulum = {
    type: "pendulum",
    release,
    start: 0,
    pendulum: { mass: 2, arm: 0.4, moment: 0.5, rest: 0 },
  };
  return prepareMotionPendulum(profile);
}

describe("prepareMotionPendulumSample", () => {
  test("starts at the amplitude at rest with the gravity torque's acceleration", () => {
    const p: IPreparedMotionPendulum = prepared(60);
    const state: IAutoMovieMotionProfile.IState = prepareMotionPendulumSample(p)(0);
    assert.equal(state.value, p.amplitude);
    assert.equal(state.rate, 0);
    assert.equal(state.acceleration, -p.omega * p.omega * Math.sin(p.amplitude));
  });

  test("conserves energy: rate^2 = 2 ω^2 (cos θ - cos θ0) along the swing", () => {
    const p: IPreparedMotionPendulum = prepared(75);
    const at = prepareMotionPendulumSample(p);
    for (const t of [0.05, 0.31, 0.77, 1.4, 2.9]) {
      const { value, rate, acceleration }: IAutoMovieMotionProfile.IState = at(t);
      const expected: number = 2 * p.omega * p.omega * (Math.cos(value) - Math.cos(p.amplitude));
      assert.ok(Math.abs(rate * rate - expected) < 1e-9 * p.omega * p.omega, `t = ${t}`);
      assert.ok(Math.abs(acceleration + p.omega * p.omega * Math.sin(value)) < 1e-12);
    }
  });

  test("crosses rest at a quarter period with the greatest rate and returns after a full period", () => {
    const p: IPreparedMotionPendulum = prepared(50);
    const at = prepareMotionPendulumSample(p);
    const period: number = (4 * p.quarter) / p.omega;
    assert.ok(Math.abs(at(period / 4).value) < 1e-12);
    assert.ok(Math.abs(Math.abs(at(period / 4).rate) - 2 * Math.abs(p.k) * p.omega) < 1e-12);
    assert.ok(Math.abs(at(period / 2).value + p.amplitude) < 1e-12);
    assert.ok(Math.abs(at(period).value - p.amplitude) < 1e-12);
    assert.ok(Math.abs(at(3 * period + 0.2).value - at(0.2).value) < 1e-12);
  });

  test("holds still for a release at rest", () => {
    const at = prepareMotionPendulumSample(prepared(0));
    assert.deepEqual(at(1.3), { value: 0, rate: 0, acceleration: 0 });
  });
});
