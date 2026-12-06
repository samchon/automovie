import type { IAutoMovieStepPlanner } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStepPlannerSwing } from "./prepareStepPlannerSwing";

const FROM: IAutoMovieStepPlanner.IPlacement = {
  point: [1, -2],
  yaw: Math.PI - 0.2,
  pitch: 0.1,
  clearance: 0,
};

const TO: IAutoMovieStepPlanner.IPlacement = {
  point: [3, 2],
  yaw: -Math.PI + 0.2,
  pitch: 0.5,
  clearance: 0,
};

describe("prepareStepPlannerSwing", () => {
  test("clamps out-of-range ratios to the endpoints and wraps yaw the short way", () => {
    const swing = prepareStepPlannerSwing(FROM, TO, 0.12, 0.25);
    const start = swing(-0.5);
    assert.deepEqual(start.point, [1, -2]);
    assert.ok(Math.abs(start.yaw - FROM.yaw) <= 1e-15);
    assert.ok(Math.abs(start.pitch - 0.1) <= 1e-15);
    assert.equal(start.clearance, 0);

    const end = swing(1.5);
    assert.deepEqual(end.point, [3, 2]);
    // Short-arc delta from pi - 0.2 to -pi + 0.2 is +0.4 rad, reaching pi + 0.2.
    assert.ok(Math.abs(end.yaw - (FROM.yaw + 0.4)) <= 1e-12);
    assert.ok(Math.abs(end.pitch - 0.5) <= 1e-15);
    assert.ok(Math.abs(end.clearance) <= 1e-16);
  });

  test("reaches the quintic smoother midpoint and peak sine lift at u = 0.5", () => {
    // At u = 0.5, 6u^5 - 15u^4 + 10u^3 = 0.5 and sin(pi / 2) = 1.
    const mid = prepareStepPlannerSwing(FROM, TO, 0.12, 0.25)(0.5);
    assert.ok(Math.abs(mid.point[0] - 2) <= 1e-15);
    assert.ok(Math.abs(mid.point[1]) <= 1e-15);
    assert.ok(Math.abs(mid.yaw - (FROM.yaw + 0.2)) <= 1e-12);
    assert.ok(Math.abs(mid.pitch - (0.3 + 0.25)) <= 1e-15);
    assert.ok(Math.abs(mid.clearance - 0.12) <= 1e-15);
  });

  test("refuses a negative clearance height", () => {
    assert.throws(
      () => prepareStepPlannerSwing(FROM, TO, -0.01),
      /Invalid support swing placement or declared policy/,
    );
  });
});
