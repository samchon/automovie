import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { auditBandpassJerk } from "./auditBandpassJerk";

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

    assert.equal(result.undecided, false);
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
    assert.equal(hann.undecided, false);
    assert.equal(hann.peakHz, 7);
    assert.ok(Math.abs(hann.correctedPeakAmplitude - trueJerkAmp) / trueJerkAmp < 0.02);
  });

  test("rejects low-frequency smooth motion, scales strictly linearly O(N), and marks short segments undecided", (): void => {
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
    assert.equal(shortRun.undecided, false);
    assert.equal(longRun.undecided, false);
    assert.ok(shortRun.correctedBandRms < 1e-2, `expected negligible 6-8 Hz power for 1 Hz wave, got ${shortRun.correctedBandRms}`);
    // Windowed Goertzel keeps binCount O(1) across duration so total operations scale linearly O(N) (not O(N^2)).
    // Non-overlapping rectangular preserves exact N * binCount across N and 2N; multi-block Hann reuses
    // non-overlapping half-blocks with 3-bin frequency-domain Hann convolution, touching each sample once
    // (N * (binCount + 2) instead of 2 * N * binCount duplicated sample passes).
    const veryLongRun = auditBandpassJerk({ samples: makeSmooth(768), sampleRate, minHz: 6, maxHz: 8 });
    assert.equal(shortRun.binCount, longRun.binCount);
    assert.equal(longRun.binCount, veryLongRun.binCount);
    assert.ok(shortRun.binCount <= 10);
    assert.equal(shortRun.goertzelOperations, shortRun.binCount * 96);
    assert.equal(longRun.goertzelOperations, 384 * (longRun.binCount + 2));
    assert.equal(veryLongRun.goertzelOperations, 768 * (veryLongRun.binCount + 2));
    assert.equal(veryLongRun.goertzelOperations, longRun.goertzelOperations * 2);

    const shortRect = auditBandpassJerk({ samples: makeSmooth(96), sampleRate, minHz: 6, maxHz: 8, window: "rectangular" });
    const longRect = auditBandpassJerk({ samples: makeSmooth(384), sampleRate, minHz: 6, maxHz: 8, window: "rectangular" });
    const veryLongRect = auditBandpassJerk({ samples: makeSmooth(768), sampleRate, minHz: 6, maxHz: 8, window: "rectangular" });
    assert.equal(shortRect.goertzelOperations, shortRect.binCount * 96);
    assert.equal(longRect.goertzelOperations, longRect.binCount * 384);
    assert.equal(veryLongRect.goertzelOperations, longRect.goertzelOperations * 2);

    // A short segment whose DFT bins miss [6, 8] Hz must report undecided rather than zero chatter.
    const tooShort = auditBandpassJerk({ samples: makeSmooth(5), sampleRate, minHz: 6, maxHz: 8 });
    assert.equal(tooShort.binCount, 0);
    assert.equal(tooShort.undecided, true);
  });

  test("reuses half-blocks identically to direct Hann and guards odd maxWindowSeconds*sampleRate", (): void => {
    // 25 fps * 3 s = 75 (odd) -> guarded down to even 74 so halfBlock = 37 satisfies exact 50% COLA.
    const sampleRate: number = 25;
    const blockLength: number = 74;
    const freqHz: number = 7;
    const twoPiF: number = 2 * Math.PI * freqHz;
    const samples: Float64Array = new Float64Array(blockLength * 2 + 3);
    for (let n: number = 0; n < samples.length; ++n) {
      const dist: number = Math.abs(n - blockLength);
      if (dist >= 10) continue;
      const env: number = 0.5 * (1 + AutoMovieGeometryMath.cos((Math.PI * dist) / 10));
      samples[n] = 0.01 * env * AutoMovieGeometryMath.sin(twoPiF * (n / sampleRate));
    }

    const multi = auditBandpassJerk({
      samples,
      sampleRate,
      minHz: 6,
      maxHz: 8,
      window: "hann",
      maxWindowSeconds: 3,
    });
    // Direct single-block Hann centered on the exact same half-block window [37 .. 110].
    const directCenter = auditBandpassJerk({
      samples: samples.subarray(blockLength / 2, blockLength / 2 + blockLength + 3),
      sampleRate,
      minHz: 6,
      maxHz: 8,
      window: "hann",
      maxWindowSeconds: 3,
    });
    assert.equal(multi.undecided, false);
    assert.equal(multi.binCount, directCenter.binCount);
    assert.equal(multi.goertzelOperations, blockLength * 2 * (multi.binCount + 2));
    assert.ok(
      Math.abs(multi.correctedPeakAmplitude - directCenter.correctedPeakAmplitude) /
        directCenter.correctedPeakAmplitude < 1e-11,
      `half-block reuse must match direct midpoint Hann to machine precision: ${multi.correctedPeakAmplitude} vs ${directCenter.correctedPeakAmplitude}`,
    );
  });

  test("captures boundary chatter at exact Hann block endpoints and avoids overlapping tail double-counts", (): void => {
    const sampleRate: number = 24;
    const blockLength: number = 96; // 4 s at 24 fps
    const freqHz: number = 7;
    const twoPiF: number = 2 * Math.PI * freqHz;
    const makeBurst = (jerkCount: number, center: number, halfWidth: number): Float64Array => {
      const samples: Float64Array = new Float64Array(jerkCount + 3);
      for (let n: number = 0; n < samples.length; ++n) {
        const dist: number = Math.abs(n - center);
        if (dist >= halfWidth) continue;
        const env: number = 0.5 * (1 + AutoMovieGeometryMath.cos((Math.PI * dist) / halfWidth));
        samples[n] = 0.01 * env * AutoMovieGeometryMath.sin(twoPiF * (n / sampleRate));
      }
      return samples;
    };

    // 1. Boundary jerk centered right on n = blockLength (exact Hann endpoint between [0..95] and [96..191]).
    // Positive control: evaluating the two non-overlapping halves separately (the old partition) crushes
    // the boundary burst by >90% because Hann tapers to 0 at both sides of the boundary.
    const boundarySamples: Float64Array = makeBurst(192, blockLength, 12);
    const interior = auditBandpassJerk({
      samples: makeBurst(192, 48, 12),
      sampleRate,
      minHz: 6,
      maxHz: 8,
      window: "hann",
      maxWindowSeconds: 4,
    });
    const atBoundary = auditBandpassJerk({
      samples: boundarySamples,
      sampleRate,
      minHz: 6,
      maxHz: 8,
      window: "hann",
      maxWindowSeconds: 4,
    });
    const leftHalf = auditBandpassJerk({
      samples: boundarySamples.subarray(0, blockLength + 3),
      sampleRate,
      minHz: 6,
      maxHz: 8,
      window: "hann",
      maxWindowSeconds: 4,
    });
    const rightHalf = auditBandpassJerk({
      samples: boundarySamples.subarray(blockLength),
      sampleRate,
      minHz: 6,
      maxHz: 8,
      window: "hann",
      maxWindowSeconds: 4,
    });
    const nonOverlappingPeak: number = Math.max(leftHalf.correctedPeakAmplitude, rightHalf.correctedPeakAmplitude);
    assert.ok(
      nonOverlappingPeak < interior.correctedPeakAmplitude * 0.25,
      `positive control: non-overlapping Hann must severely attenuate boundary burst, got ${nonOverlappingPeak / interior.correctedPeakAmplitude}`,
    );
    assert.ok(Math.abs(atBoundary.peakHz - 7) <= 0.5, `expected peak near 7 Hz, got ${atBoundary.peakHz}`);
    const boundaryPeakRatio: number = atBoundary.correctedPeakAmplitude / interior.correctedPeakAmplitude;
    assert.ok(
      boundaryPeakRatio > 0.9 && boundaryPeakRatio < 1.1,
      `expected full boundary recovery near 1.0, got ${boundaryPeakRatio}`,
    );

    // 2. Exact segment endpoint impulses (n = 0 and n = jerkCount - 1) must remain strictly nonzero
    // under midpoint Hann (symmetric Hann w[0] = w[L - 1] = 0 zeroed them out completely).
    for (const endpoint of [0, blockLength - 1] as const) {
      const impulse: Float64Array = new Float64Array(blockLength + 3);
      // Placing a step at sample index endpoint + 3 puts a nonzero 3rd difference strictly at jerk[endpoint]
      // for endpoint = blockLength - 1, and at index 0 puts it strictly at jerk[0].
      impulse[endpoint === 0 ? 0 : blockLength + 2] = 0.01;
      const endpointAudit = auditBandpassJerk({
        samples: impulse,
        sampleRate,
        minHz: 6,
        maxHz: 8,
        window: "hann",
        maxWindowSeconds: 4,
      });
      assert.ok(
        endpointAudit.correctedPeakAmplitude > 0 && endpointAudit.correctedBandRms > 0,
        `expected strictly nonzero detection at exact Hann endpoint ${endpoint}`,
      );
    }

    // 3. Overlapping tail double-count control: jerkCount = 196 forces a tail block [100..195]
    // overlapping [96..191] by 92/96 samples. Identical localized bursts at front (48) vs tail (148)
    // must report comparable band RMS instead of +41% sqrt(2) double-count inflation in the tail.
    for (const windowKind of ["rectangular", "hann"] as const) {
      const front = auditBandpassJerk({
        samples: makeBurst(196, 48, 12),
        sampleRate,
        minHz: 6,
        maxHz: 8,
        window: windowKind,
        maxWindowSeconds: 4,
      });
      const tail = auditBandpassJerk({
        samples: makeBurst(196, 148, 12),
        sampleRate,
        minHz: 6,
        maxHz: 8,
        window: windowKind,
        maxWindowSeconds: 4,
      });
      const rmsRatio: number = tail.correctedBandRms / front.correctedBandRms;
      assert.ok(
        rmsRatio > 0.9 && rmsRatio < 1.1,
        `expected no ${windowKind} tail double-count (ratio near 1.0, naive gave ~1.414), got ${rmsRatio}`,
      );
    }
  });
});
