import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootSwingTiming } from "./prepareHumanFootSwingTiming";

describe("prepareHumanFootSwingTiming", (): void => {
  test("lifts the sole on a half sine to the clearance at mid-swing", (): void => {
    const swing = prepareHumanFootSwingTiming(0.1, 0.01);
    assert.equal(swing(0).lift, 0);
    assert.equal(swing(0.5).lift, 0.1);
    // sin π is not exactly zero in floating point.
    assert.ok(Math.abs(swing(1).lift) < 1e-16);
    assert.ok(Math.abs(swing(1 / 6).lift - 0.05) < 1e-15);
  });

  test("holds the sole's travel until it clears the bearing height, then completes it before setting down", (): void => {
    // A sole bearing within half its clearance clears at u = asin(1/2)/π = 1/6.
    const swing = prepareHumanFootSwingTiming(0.1, 0.05);
    assert.equal(swing(0).travel, 0);
    assert.equal(swing(1 / 6 - 1e-9).travel, 0);
    assert.ok(swing(1 / 6 + 1e-3).travel > 0);
    assert.equal(swing(5 / 6 + 1e-9).travel, 1);
    assert.equal(swing(1).travel, 1);
    // Symmetric about mid-swing, where half the travel is done.
    assert.ok(Math.abs(swing(0.5).travel - 0.5) < 1e-12);
    assert.ok(Math.abs(swing(0.3).travel + swing(0.7).travel - 1) < 1e-12);
  });

  test("travels over the whole swing when the bearing height reaches the clearance", (): void => {
    const swing = prepareHumanFootSwingTiming(0.05, 0.05);
    assert.ok(swing(1e-3).travel > 0);
    assert.ok(swing(1 - 1e-3).travel < 1);
  });

  test("clamps ratios outside the swing to its ends", (): void => {
    const swing = prepareHumanFootSwingTiming(0.1, 0.01);
    assert.deepEqual(swing(-0.5), swing(0));
    assert.deepEqual(swing(1.5), swing(1));
  });
});
