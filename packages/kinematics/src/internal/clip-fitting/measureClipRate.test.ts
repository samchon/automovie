import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureClipRate } from "./measureClipRate";

describe("Three-point parabolic clip rate estimation (measureClipRate)", (): void => {
  test("reproduces exact derivatives of linear and quadratic trajectories at interior and boundary knots", (): void => {
    // Channel 0: f(t) = t^2 (f'(t) = 2t); Channel 1: g(t) = 2t + 1 (g'(t) = 2) at t = [0, 0.5, 2].
    const times: readonly number[] = [0, 0.5, 2];
    const samples: readonly Float64Array[] = times.map((t) =>
      Float64Array.of(t * t, 2 * t + 1),
    );
    const row = (i: number): Float64Array => samples[i]!;

    // Interior uneven sample at t = 0.5: f'(0.5) = 1, g'(0.5) = 2.
    const atInterior = measureClipRate(row, 2, [
      { index: 0, from: 1, seconds: -0.5 },
      { index: 2, from: 1, seconds: 1.5 },
    ]);
    assert.ok(Math.abs(atInterior[0]! - 1) < 1e-12);
    assert.ok(Math.abs(atInterior[1]! - 2) < 1e-12);

    // One-sided start boundary at t = 0: f'(0) = 0, g'(0) = 2.
    const atStart = measureClipRate(row, 2, [
      { index: 1, from: 0, seconds: 0.5 },
      { index: 2, from: 0, seconds: 2 },
    ]);
    assert.ok(Math.abs(atStart[0]! - 0) < 1e-12);
    assert.ok(Math.abs(atStart[1]! - 2) < 1e-12);

    // One-sided end boundary at t = 2: f'(2) = 4, g'(2) = 2.
    const atEnd = measureClipRate(row, 2, [
      { index: 1, from: 2, seconds: -1.5 },
      { index: 0, from: 2, seconds: -2 },
    ]);
    assert.ok(Math.abs(atEnd[0]! - 4) < 1e-12);
    assert.ok(Math.abs(atEnd[1]! - 2) < 1e-12);
  });

  test("rates stay on the resolved side when two samples have indistinguishable offsets", () => {
    const samples = [0, 1, 1].map((x) => Float64Array.of(x));
    for (const direction of [1, -1]) {
      const rate = measureClipRate((i) => samples[i]!, 1, [
        { index: 0, from: 1, seconds: -direction * 1e-110 },
        { index: 2, from: 1, seconds: direction },
      ]);
      assert.equal(rate[0], 0);
      const end = measureClipRate((i) => samples[i]!, 1, [
        { index: 1, from: 2, seconds: -direction },
        { index: 0, from: 2, seconds: -direction },
      ]);
      assert.equal(end[0], 0);
    }
  });

  test("preserves non-zero parabolic slope at stance extrema so foot cancellation stays exact", (): void => {
    // At t = 0 for f(t) = (t - 0.5)^2, f(0)=0.25, f(0.5)=0, f(1)=0.25 => exact f'(0) = -1, f'(0.5) = 0, f'(1) = 1.
    const samples: readonly Float64Array[] = [
      Float64Array.of(0.25),
      Float64Array.of(0),
      Float64Array.of(0.25),
    ];
    const atZero = measureClipRate((i) => samples[i]!, 1, [
      { index: 1, from: 0, seconds: 0.5 },
      { index: 2, from: 0, seconds: 1 },
    ]);
    assert.ok(Math.abs(atZero[0]! - -1) < 1e-12);

    // Single neighbour falls back to exact secant.
    const single = measureClipRate((i) => samples[i]!, 1, [
      { index: 1, from: 0, seconds: 0.5 },
    ]);
    assert.ok(Math.abs(single[0]! - -0.5) < 1e-12);
  });
});
