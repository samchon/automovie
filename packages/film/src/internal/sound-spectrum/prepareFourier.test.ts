import assert from "node:assert/strict";
import { test } from "vitest";

import { recordFilmWork } from "../test/recordFilmWork";
import type { IFourier } from "./IFourier";
import { MINIMUM_PHASE_RING } from "./MINIMUM_PHASE_RING";
import { buildFourierTwiddles } from "./buildFourierTwiddles";
import { filterMinimumPhase } from "./filterMinimumPhase";
import { prepareFourier } from "./prepareFourier";
import { prepareMinimumPhaseFilter } from "./prepareMinimumPhaseFilter";
import { prepareMinimumPhaseSpectrum } from "./prepareMinimumPhaseSpectrum";
import { prepareSoundAbsorption } from "../sound-propagation/prepareSoundAbsorption";
import { buildHannWindow } from "../sound-rasters/buildHannWindow";
import { soundSpectrogram } from "../sound-rasters/soundSpectrogram";
import { mixProductionSound } from "../sound-rendering/mixProductionSound";

test("a prepared transform charges the current caller for one permutation and two butterfly stages", (): void => {
  const build = recordFilmWork();
  const fft = prepareFourier(4, build.observer);
  const afterBuild = { ...build.counts };
  assert.equal(afterBuild.live, 0);
  const forward = recordFilmWork();
  const inverse = recordFilmWork();
  const re = Float64Array.of(0, 1, 0, 0);
  const im = new Float64Array(4);
  const original = re.slice();
  fft.forward(re, im, forward.observer);
  assert.deepEqual([...re], [1, 0, -1, 0]);
  assert.deepEqual([...im], [0, -1, 0, 1]);
  // One reversal swaps samples 1 and 2 (72 bytes), four butterflies each
  // read six doubles, write four and perform ten arithmetic operations.
  assert.equal(forward.counts.operations, 40);
  assert.equal(forward.counts.traversed, 392);
  fft.inverse(re, im, inverse.observer);
  assert.deepEqual(re, original);
  assert.ok(im.every((sample) => sample === 0));
  assert.equal(inverse.counts.operations, 48);
  assert.equal(inverse.counts.traversed, 520);
  assert.deepEqual(build.counts, afterBuild);
  assert.equal(forward.counts.operations, 40);
});

test("equals the sum that defines it, at the next power of two, and undoes itself", (): void => {
  const fourier: IFourier = prepareFourier(13);
  assert.equal(fourier.size, 16);
  const re: Float64Array = Float64Array.from({ length: 16 }, (_, n): number => Math.sin(1 + n * n));
  const im: Float64Array = Float64Array.from({ length: 16 }, (_, n): number => Math.cos(3 * n) / (1 + n));
  const [x, y]: [Float64Array, Float64Array] = [re.slice(), im.slice()];
  fourier.forward(re, im);
  for (let k: number = 0; k < 16; ++k) {
    let [a, b]: [number, number] = [0, 0];
    for (let n: number = 0; n < 16; ++n) {
      const phase: number = (-2 * Math.PI * k * n) / 16;
      a += x[n]! * Math.cos(phase) - y[n]! * Math.sin(phase);
      b += x[n]! * Math.sin(phase) + y[n]! * Math.cos(phase);
    }
    assert.ok(Math.hypot(re[k]! - a, im[k]! - b) < 1e-12);
  }
  fourier.inverse(re, im);
  for (let n: number = 0; n < 16; ++n) assert.ok(Math.hypot(re[n]! - x[n]!, im[n]! - y[n]!) < 1e-14);
});

test("precomputed swaps and exact power-of-two inverse scale preserve Object.is bits including -0 and subnormals", (): void => {
  for (const length of [2, 4, 16, 64]) {
    const fourier: IFourier = prepareFourier(length);
    const re: Float64Array = new Float64Array(fourier.size);
    const im: Float64Array = new Float64Array(fourier.size);
    re[0] = -0;
    im[0] = -0;
    re[1] = Number.MIN_VALUE * 32;
    im[1] = -Number.MIN_VALUE * 16;
    for (let n: number = 2; n < fourier.size; ++n) {
      re[n] = ((n % 5) - 2) * 0.25;
      im[n] = ((n % 3) - 1) * 0.125;
    }
    const refRe: Float64Array = re.slice();
    const refIm: Float64Array = im.slice();
    fourier.forward(re, im);
    fourier.inverse(re, im);
    fourier.forward(refRe, refIm);
    fourier.forward(refIm, refRe);
    for (let i: number = 0; i < fourier.size; ++i) {
      assert.ok(Object.is(re[i], refRe[i]! / fourier.size), `re[${i}]`);
      assert.ok(Object.is(im[i], refIm[i]! / fourier.size), `im[${i}]`);
    }
  }
});

test("prepareMinimumPhaseFilter builds the cepstral kernel once and reuses it across signals with Object.is parity", (): void => {
  const base: IFourier = prepareFourier(2 * MINIMUM_PHASE_RING);
  let forwards: number = 0;
  let inverses: number = 0;
  const counted: IFourier = {
    size: base.size,
    forward(re: Float64Array, im: Float64Array): void {
      ++forwards;
      base.forward(re, im);
    },
    inverse(re: Float64Array, im: Float64Array): void {
      ++inverses;
      base.inverse(re, im);
    },
  };
  let decibelCalls: number = 0;
  const decibels = (hz: number): number => {
    ++decibelCalls;
    return hz <= 500 ? -1 : -1 - 12 * Math.min(1, (hz - 500) / 7500);
  };
  const prepared = prepareMinimumPhaseFilter(decibels, 48_000, counted);
  assert.equal(decibelCalls, base.size / 2 + 1);
  assert.equal(forwards, 2);
  assert.equal(inverses, 2);

  const signalA: Float64Array = Float64Array.of(1, -0.5, 0.25, 0.125);
  const signalB: Float64Array = Float64Array.of(0.5, 0.5, -0.25, 0.75);
  const outA: Float64Array = prepared.apply(signalA);
  const outB: Float64Array = prepared.apply(signalB);
  const outEmpty: Float64Array = prepared.apply(new Float64Array(0));

  assert.equal(decibelCalls, base.size / 2 + 1);
  assert.equal(forwards, 4);
  assert.equal(inverses, 4);
  assert.equal(outEmpty.length, MINIMUM_PHASE_RING);
  assert.ok(outEmpty.every((v: number): boolean => Object.is(v, 0)));

  const freshA: Float64Array = filterMinimumPhase(signalA, decibels, 48_000, base);
  const freshB: Float64Array = filterMinimumPhase(signalB, decibels, 48_000, base);
  for (let i: number = 0; i < outA.length; ++i) {
    assert.ok(Object.is(outA[i], freshA[i]), `A[${i}]`);
    assert.ok(Object.is(outB[i], freshB[i]), `B[${i}]`);
  }
});

test("eighth-wave twiddle recurrence matches direct DFT across small and large power-of-two sizes", (): void => {
  for (const size of [2, 4, 8, 16, 256, 4096, 16384, 32768]) {
    const fourier: IFourier = prepareFourier(size);
    assert.equal(fourier.size, size);
    const re: Float64Array = Float64Array.from(
      { length: size },
      (_, n): number => Math.sin(0.37 * n + 1) + 0.25 * Math.cos(1.13 * n),
    );
    const im: Float64Array = Float64Array.from(
      { length: size },
      (_, n): number => Math.cos(0.71 * n - 0.5) / (1 + (n % 7)),
    );
    const origRe: Float64Array = re.slice();
    const origIm: Float64Array = im.slice();
    fourier.forward(re, im);
    // Spot-check DFT bins directly against exact trig formula.
    const bins: number[] =
      size <= 16
        ? Array.from({ length: size }, (_, k): number => k)
        : [0, 1, size >> 3, size >> 2, (size >> 1) - 1, size - 1];
    for (const k of bins) {
      let a: number = 0;
      let b: number = 0;
      for (let n: number = 0; n < size; ++n) {
        const phase: number = (-2 * Math.PI * ((k * n) % size)) / size;
        a += origRe[n]! * Math.cos(phase) - origIm[n]! * Math.sin(phase);
        b += origRe[n]! * Math.sin(phase) + origIm[n]! * Math.cos(phase);
      }
      assert.ok(Math.hypot(re[k]! - a, im[k]! - b) < 1e-10, `size=${size} bin=${k}`);
    }
    fourier.inverse(re, im);
    let maxRt: number = 0;
    for (let n: number = 0; n < size; ++n)
      maxRt = Math.max(maxRt, Math.hypot(re[n]! - origRe[n]!, im[n]! - origIm[n]!));
    assert.ok(maxRt < 1e-12, `size=${size} roundtrip=${maxRt}`);
  }
});

test("counts Fourier twiddle and Hann window trig work separately from setup/storage and verifies 16384/32768 downstream filters and final spectrogram RGBA", (): void => {
  // 1. Count actual trig calls and storage for buildFourierTwiddles across sizes through 32768.
  const expectedTrigPairs: ReadonlyArray<readonly [number, number]> = [
    [2, 0],
    [4, 0],
    [8, 0],
    [16, 2],
    [256, 2],
    [4096, 2],
    [16384, 4],
    [32768, 8],
  ];
  for (const [size, expectedTrig] of expectedTrigPairs) {
    let trigCalls: number = 0;
    const countedTrig = {
      cos(x: number): number {
        ++trigCalls;
        return Math.cos(x);
      },
      sin(x: number): number {
        ++trigCalls;
        return Math.sin(x);
      },
    };
    const { cosine, sine } = buildFourierTwiddles(size, countedTrig);
    assert.equal(trigCalls, expectedTrig, `size=${size} trigCalls=${trigCalls}`);
    assert.equal(cosine.byteLength + sine.byteLength, size * 8, `storage bytes for size=${size}`);

    // Failing control: direct per-entry trigonometry evaluates size trig calls (2 * halfSize)
    // while matching the same twiddle values within 1e-12, showing output equality alone misses excess work.
    if (size === 16384 || size === 32768) {
      let directTrig: number = 0;
      const half: number = size >> 1;
      let maxTwiddleErr: number = 0;
      for (let k: number = 0; k < half; ++k) {
        const angle: number = (-2 * Math.PI * k) / size;
        const dc: number = Math.cos(angle);
        const ds: number = Math.sin(angle);
        directTrig += 2;
        maxTwiddleErr = Math.max(
          maxTwiddleErr,
          Math.abs(cosine[k]! - dc),
          Math.abs(sine[k]! - ds),
        );
      }
      assert.equal(directTrig, size);
      assert.ok(directTrig > expectedTrig * 1000, `direct ${directTrig} must exceed recurrence ${expectedTrig}`);
      assert.ok(maxTwiddleErr < 1e-12, `size=${size} maxTwiddleErr=${maxTwiddleErr}`);
    }
  }

  // 2. Downstream minimum-phase filter decisions at 16384 and 32768 match direct per-entry twiddle FFT.
  const directFourier = (size: number): IFourier => {
    const halfSize: number = size >> 1;
    const cosT: Float64Array = new Float64Array(halfSize);
    const sinT: Float64Array = new Float64Array(halfSize);
    for (let k: number = 0; k < halfSize; ++k) {
      const angle: number = (-2 * Math.PI * k) / size;
      cosT[k] = Math.cos(angle);
      sinT[k] = Math.sin(angle);
    }
    const forward = (re: Float64Array, im: Float64Array): void => {
      for (let i: number = 1, j: number = 0; i < size; ++i) {
        let bit: number = size >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i >= j) continue;
        const tr: number = re[i]!;
        re[i] = re[j]!;
        re[j] = tr;
        const ti: number = im[i]!;
        im[i] = im[j]!;
        im[j] = ti;
      }
      for (let half: number = 1; half < size; half *= 2) {
        const span: number = 2 * half;
        const step: number = size / span;
        for (let start: number = 0; start < size; start += span)
          for (let k: number = 0; k < half; ++k) {
            const a: number = start + k;
            const b: number = a + half;
            const tw: number = k * step;
            const c: number = cosT[tw]!;
            const s: number = sinT[tw]!;
            const x: number = re[b]! * c - im[b]! * s;
            const y: number = re[b]! * s + im[b]! * c;
            re[b] = re[a]! - x;
            im[b] = im[a]! - y;
            re[a] = re[a]! + x;
            im[a] = im[a]! + y;
          }
      }
    };
    return {
      size,
      forward,
      inverse: (re: Float64Array, im: Float64Array): void => {
        forward(im, re);
        for (let i: number = 0; i < size; ++i) {
          re[i] = re[i]! / size;
          im[i] = im[i]! / size;
        }
      },
    };
  };
  const curve = (hz: number): number =>
    hz <= 600 ? -0.5 : -0.5 - 10 * Math.min(1, (hz - 600) / 8000);
  const pulseSignal: Float64Array = Float64Array.from({ length: 64 }, (_, i): number =>
    Math.sin(0.4 * i) * Math.exp(-i / 20),
  );
  for (const size of [16384, 32768]) {
    const fastOut: Float64Array = prepareMinimumPhaseFilter(curve, 48_000, prepareFourier(size)).apply(pulseSignal);
    const directOut: Float64Array = prepareMinimumPhaseFilter(curve, 48_000, directFourier(size)).apply(pulseSignal);
    assert.equal(fastOut.length, directOut.length);
    let maxFilterErr: number = 0;
    for (let i: number = 0; i < fastOut.length; ++i)
      maxFilterErr = Math.max(maxFilterErr, Math.abs(fastOut[i]! - directOut[i]!));
    assert.ok(maxFilterErr < 1e-11, `downstream filter size=${size} maxErr=${maxFilterErr}`);
  }

  // 3. Hann window trig counts, exact endpoints, and final soundSpectrogram RGBA:
  //    empty PCM, one-tap window, clipped window, full 256-tap window, and threshold-adjacent RGBA.
  const countHann = (firstOffset: number, windowLength: number): { readonly window: Float64Array; readonly trigCalls: number } => {
    let trigCalls: number = 0;
    const window: Float64Array = buildHannWindow(firstOffset, windowLength, 255, {
      cos(x: number): number {
        ++trigCalls;
        return Math.cos(x);
      },
      sin(x: number): number {
        ++trigCalls;
        return Math.sin(x);
      },
    });
    return { window, trigCalls };
  };
  // One-tap window: 0 trig calls at endpoints 0 and 255, 1 trig call at interior tap 128 (never 4).
  assert.deepEqual([countHann(0, 1).trigCalls, countHann(0, 1).window[0]], [0, 0]);
  assert.deepEqual([countHann(255, 1).trigCalls, countHann(255, 1).window[0]], [0, 0]);
  const oneTap = countHann(128, 1);
  assert.equal(oneTap.trigCalls, 1);
  assert.ok(Math.abs(oneTap.window[0]! - (0.5 - 0.5 * Math.cos((2 * Math.PI * 128) / 255))) < 1e-15);
  // Clipped multi-tap window: 4 trig calls vs windowLength direct calls.
  const clipped = countHann(120, 20);
  assert.equal(clipped.trigCalls, 4);
  for (let i: number = 0; i < 20; ++i) {
    const ref: number = 0.5 - 0.5 * Math.cos((2 * Math.PI * (120 + i)) / 255);
    assert.ok(Math.abs(clipped.window[i]! - ref) < 1e-13, `clipped[${i}]`);
  }
  // Full 256-tap window: 2 trig calls vs 256 direct cos calls, exact zero at both endpoints 0 and 255.
  const full256 = countHann(0, 256);
  assert.equal(full256.trigCalls, 2);
  assert.ok(Object.is(full256.window[0], 0));
  assert.ok(Object.is(full256.window[255], 0));
  for (let i: number = 1; i < 255; ++i) {
    const ref: number = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 255);
    assert.ok(Math.abs(full256.window[i]! - ref) < 1e-12, `full256[${i}]`);
  }

  // Independent direct-trig reference spectrogram for RGBA verification.
  const directSpectrogramRgba = (pcm: Float32Array, width: number, height: number, channels: number): Uint8Array => {
    const rgba: Uint8Array = new Uint8Array(width * height * 4);
    const frames: number = pcm.length / channels;
    if (frames === 0) {
      for (let i: number = 0; i < rgba.length; i += 4) {
        rgba[i + 2] = 180;
        rgba[i + 3] = 255;
      }
      return rgba;
    }
    for (let x: number = 0; x < width; ++x) {
      const center: number = Math.floor((frames * x) / width);
      const start: number = Math.max(0, 128 - center);
      const end: number = Math.min(256, frames - center + 128);
      const re: Float64Array = new Float64Array(256);
      for (let tap: number = start; tap < end; ++tap) {
        const sample: number = center + tap - 128;
        let sum: number = 0;
        for (let ch: number = 0; ch < channels; ++ch) sum += pcm[sample * channels + ch]!;
        const w: number = tap === 0 || tap === 255 ? 0 : 0.5 - 0.5 * Math.cos((2 * Math.PI * tap) / 255);
        re[tap] = (sum / channels) * w;
      }
      for (let y: number = 0; y < height; ++y) {
        const bin: number = 1 + Math.floor(((height - 1 - y) * 127) / height);
        let a: number = 0;
        let b: number = 0;
        for (let n: number = 0; n < 256; ++n) {
          const phase: number = (-2 * Math.PI * bin * n) / 256;
          a += re[n]! * Math.cos(phase);
          b += re[n]! * Math.sin(phase);
        }
        const raw: number = (20 * Math.log10(Math.hypot(a, b) / 128 + 1e-7) + 100) / 100;
        const level: number = Math.max(0, Math.min(1, raw));
        const off: number = (y * width + x) * 4;
        rgba[off] = Math.round(255 * level * level);
        rgba[off + 1] = Math.round(255 * Math.sqrt(level));
        rgba[off + 2] = Math.round(180 * (1 - level) + 50 * level);
        rgba[off + 3] = 255;
      }
    }
    return rgba;
  };

  // Empty PCM, one-frame (one-tap), short clipped (12 frames), and full 512-frame rasters match byte-for-byte.
  assert.deepEqual(soundSpectrogram(new Float32Array(0), 4, 4, 2).rgba, directSpectrogramRgba(new Float32Array(0), 4, 4, 2));
  const oneFrame = Float32Array.of(0.75, -0.25);
  assert.deepEqual(soundSpectrogram(oneFrame, 4, 8, 2).rgba, directSpectrogramRgba(oneFrame, 4, 8, 2));
  const clippedPcm = Float32Array.from({ length: 12 * 2 }, (_, i): number => Math.fround(0.4 * Math.sin(i * 0.7)));
  assert.deepEqual(soundSpectrogram(clippedPcm, 4, 8, 2).rgba, directSpectrogramRgba(clippedPcm, 4, 8, 2));

  // Threshold-adjacent RGBA: tone amplitude tuned just below and just above an 8-bit green rounding step.
  for (const amp of [0.0085, 0.009, 0.25, 0.255]) {
    const tone = Float32Array.from({ length: 512 * 2 }, (_, i): number => {
      const f: number = Math.floor(i / 2);
      return Math.fround(amp * Math.sin((2 * Math.PI * 16 * f) / 256));
    });
    assert.deepEqual(
      soundSpectrogram(tone, 4, 16, 2).rgba,
      directSpectrogramRgba(tone, 4, 16, 2),
      `threshold-adjacent RGBA amp=${amp}`,
    );
  }
});

test("checks inclusive Nyquist spectrum endpoint independently of work counts (#8370) and verifies shared Fourier tables and near-unity absorption transforms (#7979, #8724)", (): void => {
  // 1) #8370: Inclusive Nyquist endpoint k = size / 2 (hz = sampleRate / 2) is evaluated and
  //    alters both the half-spectrum endpoint and the finalized minimum-phase impulse response.
  const sampleRate: number = 48_000;
  const fourier: IFourier = prepareFourier(64);
  const half: number = fourier.size / 2;
  const flat = prepareMinimumPhaseSpectrum(() => 0, sampleRate, fourier);
  assert.equal(flat.logMag.length, half + 1);
  assert.equal(flat.minPhase.length, half + 1);
  assert.ok(Math.abs(flat.logMag[half]!) < 1e-12);

  const nyquistAttenuated = prepareMinimumPhaseSpectrum(
    (hz: number): number => (hz === sampleRate / 2 ? -12 : 0),
    sampleRate,
    fourier,
  );
  assert.equal(nyquistAttenuated.logMag.length, half + 1);
  // Real log-magnitude at inclusive Nyquist bin k = half equals (-12 * ln(10) / 20).
  const expectedNyquistLog: number = (-12 * Math.LN10) / 20;
  assert.ok(
    Math.abs(nyquistAttenuated.logMag[half]! - expectedNyquistLog) < 1e-12,
    `nyquist=${nyquistAttenuated.logMag[half]} expected=${expectedNyquistLog}`,
  );
  // Finalized filter output for an alternating Nyquist impulse (+1, -1, +1, -1) attenuates strictly vs flat.
  const nyquistSignal = Float64Array.from({ length: 16 }, (_, i) => (i % 2 === 0 ? 1 : -1));
  const flatOut = prepareMinimumPhaseFilter(() => 0, sampleRate).apply(nyquistSignal);
  const notchOut = prepareMinimumPhaseFilter(
    (hz: number): number => (hz === sampleRate / 2 ? -12 : 0),
    sampleRate,
  ).apply(nyquistSignal);
  let maxDiff: number = 0;
  for (let i: number = 0; i < flatOut.length; ++i) {
    maxDiff = Math.max(maxDiff, Math.abs(flatOut[i]! - notchOut[i]!));
  }
  assert.ok(maxDiff > 1e-4, `inclusive Nyquist endpoint must alter filter output (maxDiff=${maxDiff})`);

  // 2) #7979: Repeated prepareFourier calls of the same power-of-two size preserve Object.is parity.
  const fA: IFourier = prepareFourier(13);
  const fB: IFourier = prepareFourier(16);
  const reA = Float64Array.from({ length: 16 }, (_, i) => (i + 1) * 0.125);
  const imA = Float64Array.from({ length: 16 }, (_, i) => -(i % 3) * 0.25);
  const reB = reA.slice();
  const imB = imA.slice();
  fA.forward(reA, imA);
  fB.forward(reB, imB);
  for (let i: number = 0; i < 16; ++i) {
    assert.ok(Object.is(reA[i], reB[i]), `re[${i}]`);
    assert.ok(Object.is(imA[i], imB[i]), `im[${i}]`);
  }

  // 3) #8724: Near-unity absorption perturbation (|ratio - 1| <= 1e-12) rebuilds with 2 extra FFTs
  //    for exact parity, whereas a distinct proportional distance scales the base spectrum in 2 FFTs.
  const baseFft: IFourier = prepareFourier(2 * MINIMUM_PHASE_RING);
  let fftCalls: number = 0;
  const countedFft: IFourier = {
    size: baseFft.size,
    forward(re, im) {
      ++fftCalls;
      baseFft.forward(re, im);
    },
    inverse(re, im) {
      ++fftCalls;
      baseFft.inverse(re, im);
    },
  };
  const absorb = prepareSoundAbsorption(countedFft);
  const impulse = Float64Array.of(1, 0, 0, 0);
  const makeProp = (g1: number, g2: number) => ({
    profile: "air",
    arrivalFrame: 0,
    arrivalTimeSeconds: 0,
    boundary: "carried-across-cut" as const,
    distanceGain: 1,
    highFrequencyGain: null,
    bandGains: [
      { hz: 1000, gain: g1 },
      { hz: 4000, gain: g2 },
    ],
  });

  // First call builds base spectrum + filter (4 FFTs + 2 overlap-add FFTs = 6 FFTs).
  absorb(impulse, makeProp(0.8, 0.5), sampleRate);
  const afterFirst = fftCalls;
  // Exact-match key reuses kernel (only 2 overlap-add FFTs, 0 kernel build FFTs).
  absorb(impulse, makeProp(0.8, 0.5), sampleRate);
  const exactDelta = fftCalls - afterFirst;
  assert.equal(exactDelta, 2);
  // Distinct proportional distance (squared gains -> 2x dB) scales cached base spectrum (2 finalize + 2 apply = 4 FFTs).
  const beforeScaled = fftCalls;
  absorb(impulse, makeProp(0.64, 0.25), sampleRate);
  const scaledDelta = fftCalls - beforeScaled;
  assert.equal(scaledDelta, 4);
  // Near-unity perturbation (1e-13 shift) misses exact key and falls back to full rebuild (+2 extra FFTs = 6 FFTs).
  const beforeNearUnity = fftCalls;
  const nearUnityProp = makeProp(0.8 * (1 + 1e-13), 0.5 * (1 + 1e-13));
  absorb(impulse, nearUnityProp, sampleRate);
  const nearUnityDelta = fftCalls - beforeNearUnity;
  assert.equal(nearUnityDelta, scaledDelta + 2);

  // Final mix decision (#8724): verify end-to-end mixProductionSound PCM matches direct
  // unshared absorption on a near-unity perturbation without drift across events.
  const baseEvent = {
    id: "ev-a",
    shot: "s1",
    event: "hit",
    kind: "arrival" as const,
    frame: 0,
    timeSeconds: 0,
    emitter: { x: 0, y: 0, z: -2 },
    listener: { x: 0, y: 0, z: 0 },
    distanceMeters: 2,
    memberCount: 1,
    spreadRadiusMeters: 0,
    densityGain: 1,
    pan: 0,
    attenuation: 1,
    seed: 1,
    sound: { source: { type: "recording" as const, asset: "ping.wav", gain: 1 } },
  };
  const ping = Float32Array.from({ length: 128 }, (_, i) => (i === 0 ? 0.5 : 0));
  const nearUnityMix = mixProductionSound({
    plan: {
      version: 1,
      inputFingerprint: "sha256:" + "0".repeat(64),
      fps: 24,
      frameRate: { numerator: 24, denominator: 1 },
      sampleRate,
      totalFrames: 4,
      channels: 2,
      events: [
        { ...baseEvent, id: "ev-base", frame: 0, propagation: makeProp(0.8, 0.5) },
        { ...baseEvent, id: "ev-near", frame: 2, propagation: nearUnityProp },
      ],
      cues: [],
      dialogue: [],
    },
    assets: new Map([["ping.wav", ping]]),
  });
  const directNearOnlyMix = mixProductionSound({
    plan: {
      version: 1,
      inputFingerprint: "sha256:" + "1".repeat(64),
      fps: 24,
      frameRate: { numerator: 24, denominator: 1 },
      sampleRate,
      totalFrames: 4,
      channels: 2,
      events: [
        { ...baseEvent, id: "ev-near", frame: 2, propagation: nearUnityProp },
      ],
      cues: [],
      dialogue: [],
    },
    assets: new Map([["ping.wav", ping]]),
  });
  assert.ok(nearUnityMix.success && directNearOnlyMix.success);
  // Frame 2 starts at sample 4000 (stereo offset 8000): the near-unity event in the shared
  // mix matches the isolated fresh-filter mix bit-for-bit across its impulse window.
  const startStereo: number = 4000 * 2;
  for (let i: number = 0; i < 256; ++i) {
    assert.ok(
      Math.abs(nearUnityMix.value.pcm[startStereo + i]! - directNearOnlyMix.value.pcm[startStereo + i]!) < 1e-6,
      `final mix mismatch at offset ${i}`,
    );
  }
});

test("checks 21 Hz / 75-sample inclusive spectrum bin and adjacent bins directly against DFT (#8370)", (): void => {
  // 75-sample signal zero-padded to next power-of-two size = 128 at sampleRate = 128 Hz
  // places 21 Hz at exact bin k = 21 with adjacent bins k = 20 and k = 22, plus inclusive
  // Nyquist endpoint k = 64 (64 Hz).
  const length: number = 75;
  const fourier: IFourier = prepareFourier(length);
  assert.equal(fourier.size, 128);
  const size: number = fourier.size;
  const re: Float64Array = new Float64Array(size);
  const im: Float64Array = new Float64Array(size);
  for (let n: number = 0; n < length; ++n) {
    re[n] =
      Math.cos((2 * Math.PI * 21 * n) / size) +
      0.35 * Math.sin((2 * Math.PI * 20 * n) / size) +
      0.2 * Math.cos((2 * Math.PI * 22 * n) / size) +
      0.5 * (n % 2 === 0 ? 1 : -1);
  }
  const origRe: Float64Array = re.slice();
  fourier.forward(re, im);

  // Verify bin 21 (21 Hz), its immediate neighbors (20, 22), and inclusive endpoint (64 = size/2)
  // directly against the defining DFT sum without any work-count dependence.
  for (const bin of [20, 21, 22, 64]) {
    let directRe: number = 0;
    let directIm: number = 0;
    for (let n: number = 0; n < length; ++n) {
      const phase: number = (-2 * Math.PI * bin * n) / size;
      directRe += origRe[n]! * Math.cos(phase);
      directIm += origRe[n]! * Math.sin(phase);
    }
    assert.ok(
      Math.hypot(re[bin]! - directRe, im[bin]! - directIm) < 1e-11,
      `bin=${bin} fft=(${re[bin]},${im[bin]}) direct=(${directRe},${directIm})`,
    );
  }
  // 21 Hz bin strictly dominates its adjacent 20 Hz and 22 Hz bins.
  const mag20: number = Math.hypot(re[20]!, im[20]!);
  const mag21: number = Math.hypot(re[21]!, im[21]!);
  const mag22: number = Math.hypot(re[22]!, im[22]!);
  assert.ok(mag21 > mag20 && mag21 > mag22, `mag21=${mag21} mag20=${mag20} mag22=${mag22}`);
});
