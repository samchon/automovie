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

  test("handles infinite reach ceilings, infinite distances, tiny margins, and 1-ulp rounding cleanly", (): void => {
    // Infinite maxReach (e.g. unbounded prismatic slide) must preserve finite distance instead of returning 0/NaN.
    assert.equal(softminReach(2.5, Infinity), 2.5);
    assert.equal(softminReach(2.5, Infinity, 0.1), 2.5);
    // Infinite target distance against a finite ceiling clamps to maxReach.
    assert.equal(softminReach(Infinity, 1.2), 1.2);
    // Invalid / non-positive / NaN inputs return 0 cleanly.
    assert.equal(softminReach(Number.NaN, 1), 0);
    assert.equal(softminReach(1, Number.NaN), 0);
    assert.equal(softminReach(-1, 1), 0);
    assert.equal(softminReach(1, 0), 0);
    // Very small margin overflowing (maxReach - distance) / margin stays bounded in [0, min(d, L)].
    const tinyMarginInterior: number = softminReach(0.25, 1, Number.MIN_VALUE);
    assert.ok(tinyMarginInterior >= 0 && tinyMarginInterior <= 0.25);
    const tinyMarginFar: number = softminReach(5, 1, Number.MIN_VALUE);
    assert.ok(tinyMarginFar >= 0 && tinyMarginFar <= 1);
    // Interior distance very close to 0 never exceeds distance due to rounding.
    const small: number = softminReach(1e-12, 1, 0.05);
    assert.ok(small >= 0 && small <= 1e-12);
  });
});
