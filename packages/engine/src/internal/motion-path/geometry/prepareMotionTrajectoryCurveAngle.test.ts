import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionTrajectoryCurvature } from "./prepareMotionTrajectoryCurvature";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";
import { prepareMotionTrajectoryCurveAngle } from "./prepareMotionTrajectoryCurveAngle";

const bloss = (offset: number): IMotionTrajectoryPathCurve => ({
  start: 0.1,
  rate: 0,
  inserted: true,
  bloss: { offset, full: 4, change: 0.5 },
});

describe("prepareMotionTrajectoryCurveAngle", () => {
  test("integrates a clothoid's linear curvature from the start angle", () => {
    const angle = prepareMotionTrajectoryCurveAngle({ start: 0.2, rate: 0.5, inserted: false }, 1);
    assert.equal(angle(0), 1);
    // 1 + 0.2 * 2 + 0.5 * 2^2 / 2.
    assert.equal(angle(2), 2.4);
  });

  test("integrates a whole Bloss easement to half its curvature change", () => {
    const angle = prepareMotionTrajectoryCurveAngle(bloss(0), 1);
    assert.equal(angle(0), 1);
    // B(t) = t^3 - t^4 / 2: B(1/2) = 3/32 and B(1) = 1/2, over L = 4.
    assert.ok(nclose(angle(2), 1 + 0.1 * 2 + 0.5 * 4 * (3 / 32), 1e-15));
    assert.ok(nclose(angle(4), 1 + 0.1 * 4 + 0.5 * 4 * 0.5, 1e-15));
  });

  test("starts an offset Bloss row at its own share", () => {
    const angle = prepareMotionTrajectoryCurveAngle(bloss(2), 1);
    // t0 = 1/2, b(t0) = 3/4 - 1/4: 1 + 0.2 + 0.5 (4 (1/2 - 3/32) - 1/2 * 2).
    assert.equal(angle(0), 1);
    assert.ok(nclose(angle(2), 1 + 0.2 + 0.5 * (4 * (0.5 - 3 / 32) - 1), 1e-15));
  });

  test("turns at the row's curvature", () => {
    for (const curve of [bloss(0), bloss(1), { start: -0.3, rate: 0.25, inserted: false }]) {
      const angle = prepareMotionTrajectoryCurveAngle(curve, 0.7);
      const curvature = prepareMotionTrajectoryCurvature(curve);
      for (const u of [0.5, 1.5, 2.5]) {
        const h = 1e-5;
        assert.ok(nclose((angle(u + h) - angle(u - h)) / (2 * h), curvature(u), 1e-8), `${u}`);
      }
    }
  });
});
