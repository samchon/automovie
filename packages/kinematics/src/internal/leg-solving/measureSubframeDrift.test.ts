import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { auditMotionSamples } from "./auditMotionSamples";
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

const band = { minHz: 6, maxHz: 8, maxWindowSeconds: 4, window: "hann" } as const;

test.each([96, 192])("rig motion audit shares %i frame intervals and separates an impact and a cut", (size) => {
  const seconds = Array.from({ length: size + 1 }, (_, index) => index / 24);
  const at = new Map<number, string[]>();
  const request: auditMotionSamples.IProps = {
    seconds, sampleRate: 24, breaks: [3, 1, 1],
    evaluate: (second, side) => {
      const calls = at.get(second) ?? [];
      calls.push(side);
      at.set(second, calls);
      if (second < 1 || (second === 1 && side === "left")) return 2 * second;
      if (second < 3 || (second === 3 && side === "left")) return 2 - second;
      return 9;
    },
  };
  assert.deepEqual(auditMotionSamples(request), []);
  assert.equal(at.size, 0);
  const rows = auditMotionSamples({ ...request, jerk: band, drift: { substeps: 3 } });
  assert.deepEqual(rows.map(({ start, end }) => [start, end]), [[0, 1], [1, 3], [3, size / 24]]);
  assert.equal(at.size, 4 * size + 1);
  for (const [second, calls] of at)
    if (second === 1 || second === 3) assert.deepEqual(calls, ["left", "right"]);
    else assert.equal(calls.length, 1);
  for (const { drift, jerk, reason } of rows) {
    assert.equal(reason, undefined);
    assert.ok(drift && drift.maxDrift < 1e-15 && drift.rmsDrift < 1e-15);
    assert.ok(jerk && jerk.totalRms < 1e-10);
  }
});

test("rig motion audit measures an off-grid cubic and leaves absent bands unresolved", () => {
  const request: auditMotionSamples.IProps = {
    seconds: [0, 1, 2],
    sampleRate: 1,
    breaks: [0.5],
    drift: { substeps: 3 },
    jerk: { ...band, minHz: 0.1, maxHz: 0.4 },
    evaluate: (second, side) => second < 0.5 || (second === 0.5 && side === "left")
      ? second * (0.5 - second) * (1 + second) : -5,
  };
  const [left, right] = auditMotionSamples(request);
  const reference = [0.125, 0.25, 0.375].map((x) => x * (0.5 - x) * (1 + x));
  assert.equal(left?.drift?.worstSecond, 0.25);
  assert.equal(left?.drift?.maxDrift, reference[1]);
  assert.equal(left?.drift?.rmsDrift, Math.sqrt(reference.reduce((sum, x) => sum + x * x, 0) / 3));
  assert.equal(right?.drift?.maxDrift, 0);
  assert.equal(right?.drift?.evaluatedSubframes, 6);
  assert.ok(left?.jerk?.undecided && right?.jerk?.undecided && left.reason && right.reason);
  for (const row of auditMotionSamples({ ...request, jerk: band }))
    assert.ok(row.reason?.includes("Nyquist") && row.jerk === undefined);
  assert.ok(auditMotionSamples({ ...request, seconds: [0, 1.1, 2] })[0]?.reason);
});

test("auditMotionSamples validates drift and jerk independently and preserves the valid measurement", () => {
  const { sin } = AutoMovieGeometryMath;
  const uniform = Array.from({ length: 65 }, (_, i) => i / 32);
  const jerkBand = { minHz: 2, maxHz: 8, maxWindowSeconds: 1, window: "rectangular" as const };
  const signal = (second: number): number => sin(8 * Math.PI * second) + 0.1 * second * second;

  // 1. Bad drift substeps (0) with valid jerk clock: keep jerk identical to jerk-only, zero extra reads.
  let jerkOnlyReads = 0;
  const [jerkOnly] = auditMotionSamples({
    seconds: uniform,
    sampleRate: 32,
    breaks: [],
    jerk: jerkBand,
    evaluate: (t) => {
      ++jerkOnlyReads;
      return signal(t);
    },
  });
  let badDriftReads = 0;
  const [badDrift] = auditMotionSamples({
    seconds: uniform,
    sampleRate: 32,
    breaks: [],
    drift: { substeps: 0 },
    jerk: jerkBand,
    evaluate: (t) => {
      ++badDriftReads;
      return signal(t);
    },
  });
  assert.ok(jerkOnly?.jerk && !jerkOnly.jerk.undecided);
  assert.deepEqual(badDrift?.jerk, jerkOnly.jerk);
  assert.equal(badDrift?.drift, undefined);
  assert.equal(badDriftReads, jerkOnlyReads);
  assert.match(badDrift?.reason ?? "", /interior samples/i);

  // 2. Nonuniform strictly increasing seconds with valid drift and jerk: keep drift identical to drift-only.
  const perturbed = uniform.slice();
  perturbed[17] = perturbed[17]! + 1 / 128;
  const [driftOnly] = auditMotionSamples({
    seconds: perturbed,
    sampleRate: 32,
    breaks: [],
    drift: { substeps: 3 },
    evaluate: (t) => signal(t),
  });
  const [badJerkClock] = auditMotionSamples({
    seconds: perturbed,
    sampleRate: 32,
    breaks: [],
    drift: { substeps: 3 },
    jerk: jerkBand,
    evaluate: (t) => signal(t),
  });
  assert.ok(driftOnly?.drift);
  assert.deepEqual(badJerkClock?.drift, driftOnly.drift);
  assert.equal(badJerkClock?.jerk, undefined);
  assert.match(badJerkClock?.reason ?? "", /frame clock/i);

  // 3. Both drift and jerk invalid: single unavailable row naming both invalid settings, zero evaluations.
  let bothBadReads = 0;
  const bothBad = auditMotionSamples({
    seconds: perturbed,
    sampleRate: 32,
    breaks: [],
    drift: { substeps: 0 },
    jerk: jerkBand,
    evaluate: (t) => {
      ++bothBadReads;
      return signal(t);
    },
  });
  assert.equal(bothBad.length, 1);
  assert.equal(bothBadReads, 0);
  assert.equal(bothBad[0]!.drift, undefined);
  assert.equal(bothBad[0]!.jerk, undefined);
  assert.match(bothBad[0]!.reason ?? "", /interior samples/i);
  assert.match(bothBad[0]!.reason ?? "", /frame clock/i);
});

test("Check spectral normalization and operation bounds across shifted windows", () => {
  const { sin, cos } = AutoMovieGeometryMath;
  for (const length of [75, 96])
    for (const window of ["hann", "rectangular"] as const)
      for (const shift of [0, Math.floor(length / 2), length - 1]) {
        const rate = length === 75 ? 21 : 24;
        const count = length * 4;
        const seconds = Array.from({ length: count + 3 }, (_, i) => i / rate);
        const samples = seconds.map((t, i) => sin(14 * Math.PI * t + shift) + (i === length + shift ? 1 : 0));
        let reads = 0;
        const [row] = auditMotionSamples({
          seconds, sampleRate: rate, breaks: [],
          jerk: { ...band, window, maxWindowSeconds: length / rate },
          evaluate: () => samples[reads++]!,
        });
        const result = row?.jerk;
        assert.ok(result && !result.undecided);
        assert.equal(reads, count + 3);
        // Compare recurrence steps and pre-additions separately as upper bounds so
        // lower valid costs are never rejected. The odd hop covers seven complete blocks
        // and the remaining 41 samples.
        if (window === "rectangular") {
          assert.ok(result.goertzelOperations > 0 && result.goertzelOperations <= count * result.binCount);
          assert.equal(result.foldingAdditions, 0);
        } else if (length === 75) {
          assert.ok(result.goertzelOperations > 0 && result.goertzelOperations <= (7 * 75 + 41) * 7);
          assert.equal(result.foldingAdditions, 0);
        } else {
          assert.ok(result.goertzelOperations > 0 && result.goertzelOperations <= 3264);
          assert.ok(result.goertzelOperations < 384 * 9);
          assert.ok(result.foldingAdditions <= 384);
        }
        const step = window === "hann" ? Math.floor(length / 2) : length;
        let energy = 0;
        let raw = 0;
        let corrected = 0;
        let peak = 0;
        let peakCorrected = 0;
        for (let offset = 0; ; offset += step) {
          const weights = Array.from({ length }, (_, j) => window === "hann"
            ? 0.5 - 0.5 * cos((j + 0.5) * 2 * Math.PI / length) : 1);
          const sum = weights.reduce((total, w) => total + w, 0);
          const values = weights.slice(0, count - offset).map((w, j) => {
            const i = offset + j;
            energy += w * w;
            return w * (samples[i + 3]! - 3 * samples[i + 2]! + 3 * samples[i + 1]! - samples[i]!) * (rate * rate * rate);
          });
          for (let k = 1; k < length / 2; ++k) {
            const hz = k * rate / length;
            if (hz < 6 || hz > 8) continue;
            const a = Math.PI * k / length;
            const ratio = a / sin(a);
            const gain = ratio * ratio * ratio;
            const x = values.reduce((total, v, j) => total + v * cos(2 * a * j), 0);
            const y = values.reduce((total, v, j) => total + v * sin(2 * a * j), 0);
            const power = x * x + y * y;
            raw += power;
            corrected += power * gain * gain;
            peak = Math.max(peak, 2 * Math.sqrt(power) / sum);
            peakCorrected = Math.max(peakCorrected, 2 * Math.sqrt(power) * gain / sum);
          }
          if (offset + length >= count) break;
        }
        const close = (actual: number, expected: number): void => {
          assert.ok(Math.abs(actual - expected) < 1e-11 * expected, `${actual} vs ${expected}`);
        };
        close(result.uncorrectedBandRms, Math.sqrt(2 * raw / (length * energy)));
        close(result.correctedBandRms, Math.sqrt(2 * corrected / (length * energy)));
        close(result.uncorrectedPeakAmplitude, peak);
        close(result.correctedPeakAmplitude, peakCorrected);
      }
});
