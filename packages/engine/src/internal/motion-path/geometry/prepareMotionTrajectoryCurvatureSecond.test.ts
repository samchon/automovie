import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";
import { prepareMotionTrajectoryCurvatureRate } from "./prepareMotionTrajectoryCurvatureRate";
import { prepareMotionTrajectoryCurvatureSecond } from "./prepareMotionTrajectoryCurvatureSecond";

describe("prepareMotionTrajectoryCurvatureSecond", () => {
  test("is zero on a clothoid", () => {
    assert.equal(prepareMotionTrajectoryCurvatureSecond({ start: 0, rate: 0.4, inserted: false })(2), 0);
  });

  test("reads 6 Δκ / L^2 at a Bloss row's start, 0 at its middle and the negative at its end", () => {
    const second = prepareMotionTrajectoryCurvatureSecond({ start: 0, rate: 0, inserted: false, bloss: { full: 2, offset: 0, change: 1 } });
    assert.equal(second(0), 1.5);
    assert.equal(second(1), 0);
    assert.equal(second(2), -1.5);
  });

  test("is the derivative of the Bloss curvature rate", () => {
    const shape: IMotionTrajectoryPathCurve = { start: 0, rate: 0, inserted: false, bloss: { full: 3, offset: 0.5, change: 0.7 } };
    const rate = prepareMotionTrajectoryCurvatureRate(shape);
    const second = prepareMotionTrajectoryCurvatureSecond(shape);
    const h: number = 1e-5;
    for (const g of [0.2, 1.1, 2.3]) assert.ok(Math.abs((rate(g + h) - rate(g - h)) / (2 * h) - second(g)) < 1e-9);
  });
});
