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

    // Hann window also recovers 7 Hz peak amplitude within < 2% while suppressing out-of-band leakage.
    const hann = auditBandpassJerk({ samples, sampleRate, minHz: 6, maxHz: 8, window: "hann" });
    assert.equal(hann.undecided, false);
    assert.equal(hann.peakHz, 7);
    assert.ok(Math.abs(hann.correctedPeakAmplitude - trueJerkAmp) / trueJerkAmp < 0.02);
  });

  test("rejects low-frequency smooth motion, stays within linear O(N) work budgets, and marks short segments undecided", (): void => {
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
    const veryLongRun = auditBandpassJerk({ samples: makeSmooth(768), sampleRate, minHz: 6, maxHz: 8 });

    // 1 Hz smooth cadence has negligible leakage in the 6-8 Hz chatter band.
    assert.equal(shortRun.undecided, false);
    assert.equal(longRun.undecided, false);
    assert.ok(shortRun.correctedBandRms < 1e-2, `expected negligible 6-8 Hz power for 1 Hz wave, got ${shortRun.correctedBandRms}`);

    // Independent binCount check: [6, 8] Hz at binWidth = 0.25 Hz has exactly K = 9 bins (k = 24..32).
    assert.equal(shortRun.binCount, 9);
    assert.equal(longRun.binCount, 9);
    assert.equal(veryLongRun.binCount, 9);
    // With even-k quarter-block folding, 50%-overlapped Hann runs strictly UNDER the original
    // N * K Goertzel budget (<= 3264 < 3456 for N = 384, <= 6528 < 6912 for N = 768) plus O(N) folding adds,
    // using upper bounds so strictly cheaper valid spectral algorithms are never rejected.
    assert.ok(shortRun.goertzelOperations > 0 && shortRun.goertzelOperations <= 96 * 9);
    assert.ok(longRun.goertzelOperations > 0 && longRun.goertzelOperations <= 8 * (6 * 48 + 5 * 24), `expected <= 3264 Goertzel ops, got ${longRun.goertzelOperations}`);
    assert.ok(longRun.goertzelOperations < 384 * 9);
    assert.ok(longRun.foldingAdditions <= 8 * 48);
    assert.ok(veryLongRun.goertzelOperations > 0 && veryLongRun.goertzelOperations <= 16 * (6 * 48 + 5 * 24));
    assert.equal(veryLongRun.goertzelOperations, longRun.goertzelOperations * 2);
    assert.equal(veryLongRun.foldingAdditions, longRun.foldingAdditions * 2);

    // Non-overlapping rectangular runs stay within N * K across 96, 384, and 768 (N / 2N).
    const shortRect = auditBandpassJerk({ samples: makeSmooth(96), sampleRate, minHz: 6, maxHz: 8, window: "rectangular" });
    const longRect = auditBandpassJerk({ samples: makeSmooth(384), sampleRate, minHz: 6, maxHz: 8, window: "rectangular" });
    const veryLongRect = auditBandpassJerk({ samples: makeSmooth(768), sampleRate, minHz: 6, maxHz: 8, window: "rectangular" });
    assert.equal(shortRect.binCount, 9);
    assert.equal(longRect.binCount, 9);
    assert.equal(veryLongRect.binCount, 9);
    assert.ok(shortRect.goertzelOperations > 0 && shortRect.goertzelOperations <= 96 * 9);
    assert.ok(longRect.goertzelOperations > 0 && longRect.goertzelOperations <= 384 * 9);
    assert.ok(veryLongRect.goertzelOperations > 0 && veryLongRect.goertzelOperations <= 768 * 9);
    assert.equal(veryLongRect.goertzelOperations, longRect.goertzelOperations * 2);

    // Cost-aware selector: for K = 1 or N = 97 (1 regular block), reuse never exceeds direct B * L * K.
    const narrow = auditBandpassJerk({ samples: makeSmooth(384), sampleRate, minHz: 6.9, maxHz: 7.1 });
    assert.equal(narrow.binCount, 1);
    assert.ok(narrow.goertzelOperations <= 7 * 96 * 1, `K = 1 must not lose to reuse: ${narrow.goertzelOperations}`);
    assert.equal(narrow.foldingAdditions, 0);

    // A short segment whose DFT bins miss [6, 8] Hz must report undecided rather than zero chatter.
    const tooShort = auditBandpassJerk({ samples: makeSmooth(5), sampleRate, minHz: 6, maxHz: 8 });
    assert.equal(tooShort.binCount, 0);
    assert.equal(tooShort.undecided, true);
  });

  test("includes the exact band edge and excludes its nearest outside neighbour", (): void => {
    const sampleRate = 21;
    const samples = Float64Array.from({ length: 78 }, (_, i) =>
      AutoMovieGeometryMath.sin(2 * Math.PI * i / 3));
    // The 25th bin is exactly 7 Hz. Rounding the bin width first puts it above 7.
    for (const [minHz, maxHz] of [[6.99, 7], [7, 7.01]] as const) {
      const edge = auditBandpassJerk({ samples, sampleRate, minHz, maxHz });
      assert.equal(edge.undecided, false);
      assert.equal(edge.binCount, 1);
      assert.equal(edge.peakHz, 7);
      assert.equal(edge.goertzelOperations, 75);
    }
    const outside = auditBandpassJerk({ samples, sampleRate, minHz: 6.99, maxHz: 7 - 4 * Number.EPSILON });
    assert.equal(outside.undecided, true);
    assert.equal(outside.goertzelOperations, 0);
  });

  test("reads samples once and runs no recurrence over padding or repeated tail windows", (): void => {
    for (const count of [97, 196, 240]) {
      const samples = Array.from({ length: count + 3 }, (_, i) => AutoMovieGeometryMath.sin(2 * Math.PI * 7 * i / 24));
      for (const window of ["rectangular", "hann"] as const) {
        let reads = 0;
        const input = new Proxy(samples, {
          get(target, key, receiver) {
            if (key !== "length") ++reads;
            return Reflect.get(target, key, receiver);
          },
        });
        const result = auditBandpassJerk({ samples: input, sampleRate: 24, window });
        assert.equal(result.peakHz, 7);
        assert.equal(result.binCount, 9);
        const blocks = 1 + Math.ceil((count - 96) / 48);
        const limit = window === "rectangular" ? count : count + (blocks - 1) * 48;
        assert.ok(result.goertzelOperations <= 9 * limit, `${window} ${count}: ${result.goertzelOperations}`);
        assert.equal(reads, samples.length);
      }
    }
  });

  test("reuses odd half-blocks without folding and matches the direct midpoint Hann peak", (): void => {
    const sampleRate: number = 25;
    const blockLength: number = 74;
    const samples: Float64Array = new Float64Array(blockLength * 2 + 3);
    for (let n: number = 0; n < samples.length; ++n) {
      const dist: number = Math.abs(n - blockLength);
      if (dist >= 10) continue;
      const env: number = 0.5 * (1 + AutoMovieGeometryMath.cos((Math.PI * dist) / 10));
      samples[n] = 0.01 * env * AutoMovieGeometryMath.sin(2 * Math.PI * 7 * (n / sampleRate));
    }
    const settings = { sampleRate, minHz: 6, maxHz: 8, window: "hann", maxWindowSeconds: blockLength / sampleRate } as const;
    const multi = auditBandpassJerk({ samples, ...settings });
    const directCenter = auditBandpassJerk({ samples: samples.subarray(37, 37 + blockLength + 3), ...settings });
    assert.equal(multi.undecided, false);
    assert.equal(directCenter.undecided, false);
    assert.equal(multi.binCount, 6);
    assert.equal(multi.binCount, directCenter.binCount);
    assert.equal(multi.foldingAdditions, 0);
    assert.ok(multi.goertzelOperations > 0 && multi.goertzelOperations <= 4 * 37 * 8);
    assert.ok(Math.abs(multi.correctedPeakAmplitude - directCenter.correctedPeakAmplitude) /
      directCenter.correctedPeakAmplitude < 1e-11);
  });

  test("preserves odd block lengths for narrow bands and tracks raw vs corrected peaks independently", (): void => {
    // Counterexample 1: Fs = 25 Hz, maxWindowSeconds = 3 -> L = 75 (odd), jerkCount = 76, band [6.99, 7.01].
    // Bin k = 21 lands exactly on 7.00 Hz for L = 75; rounding down to 74 loses the sole bin and goes undecided.
    const samples25: Float64Array = new Float64Array(76 + 3);
    for (let n: number = 0; n < samples25.length; ++n) {
      samples25[n] = 0.01 * AutoMovieGeometryMath.sin(2 * Math.PI * 7 * (n / 25));
    }
    const oddNarrow = auditBandpassJerk({
      samples: samples25,
      sampleRate: 25,
      minHz: 6.99,
      maxHz: 7.01,
      window: "hann",
      maxWindowSeconds: 3,
    });
    assert.equal(oddNarrow.undecided, false);
    assert.equal(oddNarrow.binCount, 1);
    assert.equal(oddNarrow.peakHz, 7);

    // Also Fs = 21 Hz, maxWindowSeconds = 3 / 21 -> L = 3 (odd), jerkCount = 4 keeps sole 7 Hz bin.
    const samples21: Float64Array = new Float64Array(7);
    for (let n: number = 0; n < samples21.length; ++n) {
      samples21[n] = 0.01 * AutoMovieGeometryMath.sin(2 * Math.PI * 7 * (n / 21));
    }
    const tinyOdd = auditBandpassJerk({
      samples: samples21,
      sampleRate: 21,
      minHz: 6,
      maxHz: 8,
      window: "hann",
      maxWindowSeconds: 3 / 21,
    });
    assert.equal(tinyOdd.undecided, false);
    assert.equal(tinyOdd.binCount, 1);
    assert.equal(tinyOdd.peakHz, 7);

    // Counterexample 2: 2-tone signal where raw 3rd-diff peaks at 6 Hz (2*sqrt(2) > 3*sqrt(3)/2)
    // while sinc^-3-corrected continuous jerk peaks at 8 Hz (0.5 * 8^3 > 6^3).
    const fs: number = 24;
    const twoTone: Float64Array = new Float64Array(96 + 3);
    for (let n: number = 0; n < twoTone.length; ++n) {
      twoTone[n] =
        AutoMovieGeometryMath.sin((2 * Math.PI * 6 * n) / fs) +
        0.5 * AutoMovieGeometryMath.sin((2 * Math.PI * 8 * n) / fs);
    }
    const twoToneResult = auditBandpassJerk({
      samples: twoTone,
      sampleRate: fs,
      minHz: 6,
      maxHz: 8,
      window: "rectangular",
    });
    const fsCubed: number = fs * fs * fs;
    const expectedRaw6: number = 2 * Math.SQRT2 * fsCubed;
    const rate8: number = 2 * Math.PI * 8;
    const expectedCorr8: number = 0.5 * rate8 * rate8 * rate8;
    assert.equal(twoToneResult.peakHz, 8);
    assert.ok(
      Math.abs(twoToneResult.uncorrectedPeakAmplitude - expectedRaw6) / expectedRaw6 < 1e-11,
      `expected independent raw peak at 6 Hz (${expectedRaw6}), got ${twoToneResult.uncorrectedPeakAmplitude}`,
    );
    assert.ok(
      Math.abs(twoToneResult.correctedPeakAmplitude - expectedCorr8) / expectedCorr8 < 1e-11,
      `expected corrected peak at 8 Hz (${expectedCorr8}), got ${twoToneResult.correctedPeakAmplitude}`,
    );
  });

  test("matches direct midpoint Hann under half-block quarter-folding, covers boundaries, and has zero rectangular tail bias", (): void => {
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

    // 1. Half-block reuse with even-k quarter folding matches direct midpoint Hann to < 1e-11.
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
    const directBoundary = auditBandpassJerk({
      samples: boundarySamples.subarray(blockLength / 2, blockLength / 2 + blockLength + 3),
      sampleRate,
      minHz: 6,
      maxHz: 8,
      window: "hann",
      maxWindowSeconds: 4,
    });
    assert.ok(
      Math.abs(atBoundary.correctedPeakAmplitude - directBoundary.correctedPeakAmplitude) /
        directBoundary.correctedPeakAmplitude < 1e-11,
      `folded half-block reuse must match direct Hann: ${atBoundary.correctedPeakAmplitude} vs ${directBoundary.correctedPeakAmplitude}`,
    );
    // Positive control: evaluating the two non-overlapping halves separately crushes the boundary burst.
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
    assert.ok(nonOverlappingPeak < interior.correctedPeakAmplitude * 0.25);
    assert.ok(Math.abs(atBoundary.peakHz - 7) <= 0.5, `expected peak near 7 Hz, got ${atBoundary.peakHz}`);
    const boundaryPeakRatio: number = atBoundary.correctedPeakAmplitude / interior.correctedPeakAmplitude;
    assert.ok(boundaryPeakRatio > 0.9 && boundaryPeakRatio < 1.1);

    // 2. Center vs quarter-hop Hann modulation (unit jerk packet at j = 47 vs j = 71 on N = 192):
    // Squared Hann weights sum to ~1.0 at center (47) and ~0.5 at quarter-hop (71), modulating RMS by ~sqrt(0.5).
    const makeUnitJerkAt = (jerkCount: number, j: number): Float64Array => {
      const s: Float64Array = new Float64Array(jerkCount + 3);
      for (let i: number = j + 3; i < s.length; ++i) s[i] = ((i - j - 2) * (i - j - 1)) / 2;
      return s;
    };
    const atCenter = auditBandpassJerk({ samples: makeUnitJerkAt(192, 47), sampleRate, minHz: 6, maxHz: 8, window: "hann" });
    const atQuarter = auditBandpassJerk({ samples: makeUnitJerkAt(192, 71), sampleRate, minHz: 6, maxHz: 8, window: "hann" });
    assert.ok(Math.abs(atCenter.totalRms - atQuarter.totalRms) / atCenter.totalRms < 1e-12);
    const quarterRatio: number = atQuarter.correctedBandRms / atCenter.correctedBandRms;
    assert.ok(quarterRatio > 0.68 && quarterRatio < 0.74, `expected ~sqrt(0.5) quarter-hop Hann modulation, got ${quarterRatio}`);

    // 3. Exact segment endpoint impulses (n = 0 and n = L - 1) remain strictly nonzero under midpoint Hann.
    for (const endpoint of [0, blockLength - 1] as const) {
      const impulse: Float64Array = new Float64Array(blockLength + 3);
      impulse[endpoint === 0 ? 0 : blockLength + 2] = 0.01;
      const endpointAudit = auditBandpassJerk({
        samples: impulse,
        sampleRate,
        minHz: 6,
        maxHz: 8,
        window: "hann",
        maxWindowSeconds: 4,
      });
      assert.ok(endpointAudit.correctedPeakAmplitude > 0 && endpointAudit.correctedBandRms > 0);
    }

    // 4. Reviewer counterexample (jerkCount = 240, 243 samples, L = 96, rectangular):
    // Unique sample ownership guarantees identical raw/corrected RMS and peaks at x[26], x[120],
    // x[170], and x[215], matching an independent direct-DFT Parseval reference to < 1e-12.
    const makeImpulse = (idx: number): Float64Array => {
      const s: Float64Array = new Float64Array(243);
      s[idx] = 1;
      return s;
    };
    const rectImpulses = [26, 120, 170, 215].map((idx) =>
      auditBandpassJerk({
        samples: makeImpulse(idx),
        sampleRate,
        minHz: 6,
        maxHz: 8,
        window: "rectangular",
        maxWindowSeconds: 4,
      }),
    );
    const refRect = rectImpulses[0]!;
    for (let i: number = 1; i < rectImpulses.length; ++i) {
      const cur = rectImpulses[i]!;
      assert.ok(Math.abs(cur.uncorrectedBandRms - refRect.uncorrectedBandRms) / refRect.uncorrectedBandRms < 1e-12);
      assert.ok(Math.abs(cur.correctedBandRms - refRect.correctedBandRms) / refRect.correctedBandRms < 1e-12);
      assert.ok(Math.abs(cur.uncorrectedPeakAmplitude - refRect.uncorrectedPeakAmplitude) / refRect.uncorrectedPeakAmplitude < 1e-12);
      assert.ok(Math.abs(cur.correctedPeakAmplitude - refRect.correctedPeakAmplitude) / refRect.correctedPeakAmplitude < 1e-12);
    }
    const fsCubed: number = sampleRate * sampleRate * sampleRate;
    const packet: readonly number[] = [fsCubed, -3 * fsCubed, 3 * fsCubed, -fsCubed];
    let directRawEnergy: number = 0;
    let directCorrEnergy: number = 0;
    for (let k: number = 24; k <= 32; ++k) {
      const omega: number = (2 * Math.PI * k) / blockLength;
      let re: number = 0;
      let im: number = 0;
      for (let n: number = 0; n < packet.length; ++n) {
        re += packet[n]! * AutoMovieGeometryMath.cos(omega * n);
        im -= packet[n]! * AutoMovieGeometryMath.sin(omega * n);
      }
      const magSq: number = re * re + im * im;
      const freq: number = (k * sampleRate) / blockLength;
      const halfArg: number = (Math.PI * freq) / sampleRate;
      const invSinc: number = halfArg / AutoMovieGeometryMath.sin(halfArg);
      const gain: number = invSinc * invSinc * invSinc;
      directRawEnergy += (2 * magSq) / blockLength;
      directCorrEnergy += (2 * magSq * gain * gain) / blockLength;
    }
    assert.ok(Math.abs(refRect.uncorrectedBandRms - Math.sqrt(directRawEnergy / 240)) / refRect.uncorrectedBandRms < 1e-12);
    assert.ok(Math.abs(refRect.correctedBandRms - Math.sqrt(directCorrEnergy / 240)) / refRect.correctedBandRms < 1e-12);

    // 5. Overlapping tail control on jerkCount = 196 (both rectangular and Hann) + cut-split control.
    for (const windowKind of ["rectangular", "hann"] as const) {
      const front = auditBandpassJerk({ samples: makeBurst(196, 48, 12), sampleRate, minHz: 6, maxHz: 8, window: windowKind, maxWindowSeconds: 4 });
      const tail = auditBandpassJerk({ samples: makeBurst(196, 148, 12), sampleRate, minHz: 6, maxHz: 8, window: windowKind, maxWindowSeconds: 4 });
      const rmsRatio: number = tail.correctedBandRms / front.correctedBandRms;
      const peakRatio: number = tail.correctedPeakAmplitude / front.correctedPeakAmplitude;
      assert.ok(rmsRatio > 0.9 && rmsRatio < 1.1, `${windowKind} tail RMS ratio ${rmsRatio}`);
      assert.ok(peakRatio > 0.9 && peakRatio < 1.1, `${windowKind} tail peak ratio ${peakRatio}`);
    }

    // Two distinct constants separated by a cut produce zero jerk on each continuous side; a short
    // post-cut segment (jerkCount = 5 -> binWidth = 4.8 Hz -> 0 bins in [6, 8] Hz) stays undecided.
    const leftConstant = auditBandpassJerk({ samples: new Float64Array(99).fill(1.25), sampleRate, minHz: 6, maxHz: 8 });
    const rightConstant = auditBandpassJerk({ samples: new Float64Array(99).fill(-3.5), sampleRate, minHz: 6, maxHz: 8 });
    const shortPostCut = auditBandpassJerk({ samples: new Float64Array(8).fill(-3.5), sampleRate, minHz: 6, maxHz: 8 });
    assert.equal(leftConstant.undecided, false);
    assert.equal(leftConstant.correctedBandRms, 0);
    assert.equal(rightConstant.undecided, false);
    assert.equal(rightConstant.correctedBandRms, 0);
    assert.equal(shortPostCut.undecided, true);
  });
});
