import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { auditBandpassJerk, measureSubframeDrift } from "./auditSubframeChatter";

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

    // Linear curve has strictly zero subframe drift.
    const linear = measureSubframeDrift({
      seconds,
      evaluate: (t) => Float64Array.of(2 * t + 1, -0.5 * t),
      substeps: 3,
    });
    assert.ok(linear.maxDrift < 1e-15);
    assert.ok(linear.rmsDrift < 1e-15);
  });
});

describe("auditBandpassJerk", (): void => {
  test("recovers exact continuous 7 Hz sinusoidal jerk via sinc^-3 compensation where uncorrected 3rd diff underestimates by 35%", (): void => {
    // 24 fps over 4 seconds -> M = 96 jerk samples -> bin width = 0.25 Hz -> 7 Hz lands on exact bin k = 28.
    const sampleRate: number = 24;
    const jerkCount: number = 96;
    const sampleCount: number = jerkCount + 3;
    const freqHz: number = 7;
    const amplitude: number = 0.01;
    const twoPiF: number = 2 * Math.PI * freqHz;
    const trueJerkAmp: number = amplitude * twoPiF * twoPiF * twoPiF;

    const samples: Float64Array = new Float64Array(sampleCount);
    for (let n: number = 0; n < sampleCount; ++n) {
      samples[n] = amplitude * AutoMovieGeometryMath.sin(twoPiF * (n / sampleRate));
    }

    const result = auditBandpassJerk({
      samples,
      sampleRate,
      minHz: 6,
      maxHz: 8,
      window: "rectangular",
    });

    assert.equal(result.peakHz, 7);
    // Positive control: uncorrected discrete 3rd difference underestimates 7 Hz jerk by ~35.1%!
    const rawRatio: number = result.uncorrectedPeakAmplitude / trueJerkAmp;
    assert.ok(rawRatio < 0.66 && rawRatio > 0.64, `expected ~0.649 uncorrected ratio, got ${rawRatio}`);
    // sinc^-3 compensation recovers the exact analytical continuous jerk amplitude (< 0.01% error).
    const corrRelError: number = Math.abs(result.correctedPeakAmplitude - trueJerkAmp) / trueJerkAmp;
    assert.ok(corrRelError < 1e-4, `expected < 0.01% error after sinc^-3 correction, got ${corrRelError}`);
    // Parseval RMS for pure sinusoid equals amplitude / sqrt(2).
    const rmsRelError: number = Math.abs(result.correctedBandRms - trueJerkAmp * Math.SQRT1_2) / (trueJerkAmp * Math.SQRT1_2);
    assert.ok(rmsRelError < 1e-4, `expected < 0.01% RMS error, got ${rmsRelError}`);

    // Hann window also recovers 7 Hz peak amplitude within < 0.2% while suppressing out-of-band leakage.
    const hann = auditBandpassJerk({ samples, sampleRate, minHz: 6, maxHz: 8, window: "hann" });
    assert.equal(hann.peakHz, 7);
    assert.ok(Math.abs(hann.correctedPeakAmplitude - trueJerkAmp) / trueJerkAmp < 0.02);
  });

  test("rejects low-frequency smooth motion and scales linearly O(K * N) via Goertzel", (): void => {
    const sampleRate: number = 24;
    const makeSmooth = (jerkCount: number): Float64Array => {
      const samples: Float64Array = new Float64Array(jerkCount + 3);
      for (let n: number = 0; n < samples.length; ++n) {
        samples[n] = 0.5 * AutoMovieGeometryMath.sin(2 * Math.PI * 1.0 * (n / sampleRate));
      }
      return samples;
    };

    const shortRun = auditBandpassJerk({ samples: makeSmooth(96), sampleRate, minHz: 6, maxHz: 8 });
    const longRun = auditBandpassJerk({ samples: makeSmooth(384), sampleRate, minHz: 6, maxHz: 8 });

    // 1 Hz smooth cadence has negligible leakage in the 6-8 Hz chatter band.
    assert.ok(shortRun.correctedBandRms < 1e-2, `expected negligible 6-8 Hz power for 1 Hz wave, got ${shortRun.correctedBandRms}`);
    // Exact Goertzel operation count equals binCount * jerkCount (far below N^2 full DFT).
    assert.equal(shortRun.goertzelOperations, shortRun.binCount * 96);
    assert.equal(longRun.goertzelOperations, longRun.binCount * 384);
    assert.ok(shortRun.binCount <= 10);
  });
});
