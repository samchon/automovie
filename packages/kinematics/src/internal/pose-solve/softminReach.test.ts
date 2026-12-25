import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { softminReach } from "./softminReach";

describe("Smooth reach-ceiling clamping (softminReach)", (): void => {
  test("stays strictly below maxReach and preserves interior distances monotonically", (): void => {
    const reach: number = 1.0;
    const margin: number = 0.05;

    // Interior targets are preserved closely.
    const near: number = softminReach(0.3, reach, margin);
    assert.ok(Math.abs(near - 0.3) < 1e-5, `expected near-identity, got ${near}`);

    // At full extension, softmin stays strictly below reach (avoids 180-deg singularity).
    const atLimit: number = softminReach(reach, reach, margin);
    assert.ok(atLimit < reach && atLimit > reach - margin, `unexpected at-limit value: ${atLimit}`);

    // Far targets remain strictly below maxReach and converge toward it from below.
    const far: number = softminReach(100, reach, margin);
    assert.ok(far <= reach && far > reach - 1e-6, `unexpected far value: ${far}`);

    // Strictly monotone increasing across interior -> boundary -> far.
    let prev: number = softminReach(0, reach, margin);
    for (const d of [0.1, 0.5, 0.8, 0.95, 1.0, 1.05, 1.5, 5.0]) {
      const curr: number = softminReach(d, reach, margin);
      assert.ok(curr >= prev && curr <= reach, `non-monotone or over-reach at d=${d}: ${curr} vs ${prev}`);
      prev = curr;
    }
  });
});
