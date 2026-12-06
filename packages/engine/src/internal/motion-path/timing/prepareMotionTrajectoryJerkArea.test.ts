import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionTrajectoryJerkArea } from "./prepareMotionTrajectoryJerkArea";

describe("prepareMotionTrajectoryJerkArea", () => {
  test("integrates from Δ + v0 Δ^2 / 2 + a Δ^3 / 6", () => {
    const area = prepareMotionTrajectoryJerkArea({ start: 0, end: 4, from: 2, to: 0, speed: 0, acceleration: 6, anchor: "start", stretch: 0 }, 1);
    assert.equal(area(0), 0);
    assert.equal(area(2), 4 + 2 + 8);
  });

  test("has the phase's distance at Δ as its derivative", () => {
    const phase = { start: 0, end: 4, from: 1.5, to: 0, speed: 0, acceleration: -0.6, anchor: "start" as const, stretch: 0 };
    const area = prepareMotionTrajectoryJerkArea(phase, 2);
    const h: number = 1e-5;
    for (const span of [0.5, 1.7, 3])
      assert.ok(Math.abs((area(span + h) - area(span - h)) / (2 * h) - (1.5 + 2 * span - 0.3 * span * span)) < 1e-8);
  });
});
