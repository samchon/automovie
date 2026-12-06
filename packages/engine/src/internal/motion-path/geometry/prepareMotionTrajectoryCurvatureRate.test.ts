import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionTrajectoryCurvature } from "./prepareMotionTrajectoryCurvature";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";
import { prepareMotionTrajectoryCurvatureRate } from "./prepareMotionTrajectoryCurvatureRate";

describe("prepareMotionTrajectoryCurvatureRate", () => {
  test("is the clothoid's constant rate", () => {
    assert.equal(prepareMotionTrajectoryCurvatureRate({ start: 0, rate: -0.3, inserted: false })(7), -0.3);
  });

  test("peaks at 3 Δκ / 2 L in a Bloss row's middle and vanishes at its ends", () => {
    const rate = prepareMotionTrajectoryCurvatureRate({ start: 0, rate: 0, inserted: false, bloss: { full: 4, offset: 0, change: 2 } });
    assert.equal(rate(0), 0);
    assert.equal(rate(2), 0.75);
    assert.equal(rate(4), 0);
  });

  test("is the derivative of the Bloss curvature", () => {
    const shape: IMotionTrajectoryPathCurve = { start: 0.2, rate: 0, inserted: false, bloss: { full: 5, offset: 1.5, change: -0.4 } };
    const curvature = prepareMotionTrajectoryCurvature(shape);
    const rate = prepareMotionTrajectoryCurvatureRate(shape);
    const h: number = 1e-5;
    for (const g of [0.3, 1.7, 3.1])
      assert.ok(Math.abs((curvature(g + h) - curvature(g - h)) / (2 * h) - rate(g)) < 1e-10);
  });
});
