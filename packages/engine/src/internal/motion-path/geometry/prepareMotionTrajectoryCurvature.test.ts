import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionTrajectoryCurvature } from "./prepareMotionTrajectoryCurvature";

describe("prepareMotionTrajectoryCurvature", () => {
  test("grows linearly along a clothoid", () => {
    const curvature = prepareMotionTrajectoryCurvature({ start: 0.1, rate: 0.05, inserted: false });
    assert.equal(curvature(0), 0.1);
    assert.ok(Math.abs(curvature(4) - 0.3) < 1e-16);
  });

  test("eases a whole Bloss row from its start by the full change", () => {
    const curvature = prepareMotionTrajectoryCurvature({ start: 0, rate: 0, inserted: false, bloss: { full: 4, offset: 0, change: 0.2 } });
    assert.equal(curvature(0), 0);
    assert.ok(Math.abs(curvature(2) - 0.1) < 1e-16);
    assert.ok(Math.abs(curvature(4) - 0.2) < 1e-16);
  });

  test("reads a Bloss row entered part-way from the share already reached", () => {
    // Offset 1 of 4 has share 3/16 - 2/64 = 5/32 behind it; at 3 of 4 the share is 27/32.
    const curvature = prepareMotionTrajectoryCurvature({ start: 0.5, rate: 0, inserted: false, bloss: { full: 4, offset: 1, change: 1 } });
    assert.equal(curvature(0), 0.5);
    assert.ok(Math.abs(curvature(2) - (0.5 + 27 / 32 - 5 / 32)) < 1e-15);
  });
});
