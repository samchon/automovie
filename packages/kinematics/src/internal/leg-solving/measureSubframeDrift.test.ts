import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureSubframeDrift } from "./measureSubframeDrift";

describe("measureSubframeDrift", (): void => {
  test("detects mid-frame parabolic/cubic excursion invisible at keyframes while evaluating O(N * substeps)", (): void => {
    // Signal is 0 at every integer keyframe t = 0, 1, ..., 10, yet arches to 0.05 m at half-frames.
    const seconds: Float64Array = Float64Array.from({ length: 11 }, (_, i) => i);
    const evaluate = (t: number): Float64Array => {
      const frac: number = t - Math.floor(t);
      // 4 * frac * (1 - frac) peaks at 1.0 when frac = 0.5 and vanishes at integers.
      const arch: number = 0.05 * 4 * frac * (1 - frac);
      return Float64Array.of(arch);
    };

    const result = measureSubframeDrift({ seconds, evaluate, substeps: 3 });
    assert.ok(Math.abs(result.maxDrift - 0.05) < 1e-12, `expected 0.05 m midpoint drift, got ${result.maxDrift}`);
    assert.equal(result.evaluatedSubframes, 10 * 3);

    // A prepared evaluator that reuses a single Float64Array scratch buffer must match fresh-array evaluation.
    const scratch: Float64Array = new Float64Array(1);
    const reused = measureSubframeDrift({
      seconds: Float64Array.of(0, 1),
      evaluate: (t: number): Float64Array => {
        scratch[0] = 0.05 * 4 * t * (1 - t);
        return scratch;
      },
      substeps: 3,
    });
    assert.ok(Math.abs(reused.maxDrift - 0.05) < 1e-12, `expected 0.05 m with reused buffer, got ${reused.maxDrift}`);
    assert.equal(reused.worstSecond, 0.5);
    assert.equal(reused.evaluatedSubframes, 3);

    // Linear curve has strictly zero subframe drift.
    const linear = measureSubframeDrift({
      seconds,
      evaluate: (t) => Float64Array.of(2 * t + 1, -0.5 * t),
      substeps: 3,
    });
    assert.ok(linear.maxDrift < 1e-15);
    assert.ok(linear.rmsDrift < 1e-15);
    assert.equal(linear.evaluatedSubframes, 30);
  });

  test("detects mid-frame cubic overshoot missed at keyframes and stays safe with reused scratch buffers", (): void => {
    const seconds: Float64Array = Float64Array.of(0, 1, 2);

    // Pure linear motion has zero subframe drift.
    const linear = measureSubframeDrift({
      seconds,
      evaluate: (t: number): readonly number[] => [2 * t, -0.5 * t],
      substeps: 3,
    });
    assert.ok(linear.maxDrift < 1e-12);
    assert.ok(linear.rmsDrift < 1e-12);
    assert.equal(linear.evaluatedSubframes, 6);

    // Parabolic arch on two intervals with distinct endpoints: y(t) = t + 0.05 * 4 * u * (1 - u).
    // Maximum chord deviation is 0.05 at both t = 0.5 and t = 1.5; earliest worstSecond is 0.5.
    const archValue = (t: number): number => {
      const k: number = t < 1 ? 0 : 1;
      const u: number = t - k;
      return t + 0.05 * 4 * u * (1 - u);
    };
    let freshCalls: number = 0;
    const fresh = measureSubframeDrift({
      seconds,
      evaluate: (t: number): Float64Array => {
        ++freshCalls;
        return Float64Array.of(archValue(t));
      },
      substeps: 3,
    });

    // Prepared evaluator reusing a single Float64Array across calls (positive control for view aliasing).
    const scratch: Float64Array = new Float64Array(1);
    let reusedCalls: number = 0;
    const reused = measureSubframeDrift({
      seconds,
      evaluate: (t: number): Float64Array => {
        ++reusedCalls;
        scratch[0] = archValue(t);
        return scratch;
      },
      substeps: 3,
    });

    // Exact expected RMS across u = 0.25, 0.5, 0.75: deviations [0.0375, 0.05, 0.0375].
    const expectedRms: number = Math.sqrt((0.0375 * 0.0375 * 2 + 0.05 * 0.05) / 3);
    // 3 keyframe reads + 6 subframe reads = 9 evaluator calls total.
    assert.equal(freshCalls, 9);
    assert.equal(reusedCalls, 9);
    assert.equal(fresh.evaluatedSubframes, 6);
    assert.equal(reused.evaluatedSubframes, 6);
    assert.ok(Math.abs(fresh.maxDrift - 0.05) < 1e-12);
    assert.ok(Math.abs(reused.maxDrift - 0.05) < 1e-12);
    assert.ok(Math.abs(fresh.rmsDrift - expectedRms) < 1e-12);
    assert.ok(Math.abs(reused.rmsDrift - expectedRms) < 1e-12);
    assert.equal(fresh.worstSecond, 0.5);
    assert.equal(reused.worstSecond, 0.5);

    // Opposite sides of a cut with distinct constants have zero drift on each continuous segment.
    const leftCut = measureSubframeDrift({
      seconds: Float64Array.of(0, 1),
      evaluate: () => Float64Array.of(1.5),
      substeps: 3,
    });
    const rightCut = measureSubframeDrift({
      seconds: Float64Array.of(1, 2),
      evaluate: () => Float64Array.of(-2.25),
      substeps: 3,
    });
    assert.equal(leftCut.maxDrift, 0);
    assert.equal(rightCut.maxDrift, 0);
  });
});
