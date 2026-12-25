import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureClipRate } from "./measureClipRate";

describe("Shape-limited monotone Hermite & endpoint secant slopes (measureClipRate)", (): void => {
  test("eliminates preparatory twitch at plateaus and extrema while preserving linear ramps", (): void => {
    const samples: readonly Float64Array[] = [
      Float64Array.of(0, 0),
      Float64Array.of(0, 2),
      Float64Array.of(1, 4),
      Float64Array.of(1, 6),
    ];
    const row = (i: number): Float64Array => samples[i]!;

    // At sample 1 (transition from plateau 0->0 to ramp 0->1): channel 0 has dL=0, dR=1 => rate MUST be 0 (no twitch).
    // Channel 1 is linear 0->2->4 => exact slope 2.
    const atOne = measureClipRate(row, 2, [
      { index: 0, from: 1, seconds: -1 },
      { index: 2, from: 1, seconds: 1 },
    ]);
    assert.equal(atOne[0], 0);
    assert.ok(Math.abs(atOne[1]! - 2) < 1e-12);

    // At sample 2 (ramp 0->1 into plateau 1->1): channel 0 rate MUST be 0 (no overshoot).
    const atTwo = measureClipRate(row, 2, [
      { index: 1, from: 2, seconds: -1 },
      { index: 3, from: 2, seconds: 1 },
    ]);
    assert.equal(atTwo[0], 0);
    assert.ok(Math.abs(atTwo[1]! - 2) < 1e-12);
  });

  test("clamps one-sided endpoint slopes to [0, 3 * secant] with matching sign", (): void => {
    // Values [0, 0.05, 5] at t=[0, 1, 2]: unconstrained parabola has negative slope at t=0 (-2.375),
    // which reverses sign against first secant (+0.05). Limiter must clamp it to 0.
    const samples: readonly Float64Array[] = [
      Float64Array.of(0),
      Float64Array.of(0.05),
      Float64Array.of(5),
    ];
    const atZero = measureClipRate((i) => samples[i]!, 1, [
      { index: 1, from: 0, seconds: 1 },
      { index: 2, from: 0, seconds: 2 },
    ]);
    assert.equal(atZero[0], 0);

    // Steep positive endpoint: values [0, 1, 0.1] at t=[0, 1, 2]: parabola gives m = 2.95, within 3 * 1 = 3.
    // Values [0, 1, -5] at t=[0, 1, 2]: parabola gives m = 5.5 > 3 * 1 => clamped to 3.
    const steep: readonly Float64Array[] = [
      Float64Array.of(0),
      Float64Array.of(1),
      Float64Array.of(-5),
    ];
    const atSteep = measureClipRate((i) => steep[i]!, 1, [
      { index: 1, from: 0, seconds: 1 },
      { index: 2, from: 0, seconds: 2 },
    ]);
    assert.equal(atSteep[0], 3);
  });
});
