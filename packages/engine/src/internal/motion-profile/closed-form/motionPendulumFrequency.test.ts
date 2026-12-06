import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { STANDARD_GRAVITY } from "../../physical-gravity/STANDARD_GRAVITY";
import { motionPendulumFrequency } from "./motionPendulumFrequency";

describe("motionPendulumFrequency", () => {
  test("reads sqrt(m g A / I), exactly 1 when m A equals I / g", () => {
    assert.equal(motionPendulumFrequency({ mass: 2, arm: 0.5, moment: STANDARD_GRAVITY, rest: 0 }), 1);
  });

  test("matches a simple pendulum's sqrt(g / L) for a point mass, I = m L^2", () => {
    const length: number = 0.8;
    const omega: number = motionPendulumFrequency({ mass: 3, arm: length, moment: 3 * length * length, rest: 0 });
    assert.ok(Math.abs(omega - Math.sqrt(STANDARD_GRAVITY / length)) < 1e-15);
  });

  test("scales with the square root of the mass", () => {
    const base: number = motionPendulumFrequency({ mass: 1, arm: 0.3, moment: 0.2, rest: 0 });
    const heavy: number = motionPendulumFrequency({ mass: 4, arm: 0.3, moment: 0.2, rest: 0 });
    assert.ok(Math.abs(heavy - 2 * base) < 1e-14);
  });
});
