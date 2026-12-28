import type { IAutoMovieProductionSoundEvent } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFourier } from "../sound-spectrum/IFourier";
import { MINIMUM_PHASE_RING } from "../sound-spectrum/MINIMUM_PHASE_RING";
import { prepareFourier } from "../sound-spectrum/prepareFourier";
import { absorbSound } from "./absorbSound";
import { filterBands } from "./filterBands";
import { interpolateBandDecibels } from "./interpolateBandDecibels";
import { prepareSoundAbsorption } from "./prepareSoundAbsorption";

const RATE: number = 48_000;

function nextFloat64(value: number): number {
  const f64: Float64Array = Float64Array.of(value);
  const u64: BigUint64Array = new BigUint64Array(f64.buffer);
  u64[0] = u64[0]! + 1n;
  return f64[0]!;
}

/** The level in decibels of a filter's answer to an impulse at one frequency. */
function decibels(answer: Float64Array, hz: number): number {
  let [re, im]: [number, number] = [0, 0];
  for (const [n, sample] of answer.entries()) {
    re += sample * Math.cos((2 * Math.PI * hz * n) / RATE);
    im += sample * Math.sin((2 * Math.PI * hz * n) / RATE);
  }
  return 20 * Math.log10(Math.hypot(re, im));
}

test("gives each band its level, the middle of two bands the mean of their decibels, and holds the ends", (): void => {
  // 1, 3 and 40 dB down.
  const bands = [[250, 1], [1000, 3], [8000, 40]].map(([hz, loss]) => ({ hz: hz!, gain: 10 ** (-loss! / 20) }));
  const answer: Float64Array = filterBands(Float64Array.of(1), bands, RATE);
  for (const [hz, expected] of [[50, -1], [250, -1], [500, -2], [1000, -3], [Math.sqrt(8e6), -21.5], [8000, -40], [16_000, -40]] as const)
    assert.ok(Math.abs(decibels(answer, hz) - expected) < 0.05, `${hz} Hz: ${decibels(answer, hz)} dB`);
});

test("answers each sample of a long signal alike, wherever a part of it ends", (): void => {
  const bands = [{ hz: 500, gain: 1 }, { hz: 4000, gain: 0.05 }];
  const alone: Float64Array = filterBands(Float64Array.of(1), bands, RATE);
  // The parts are 8192 samples long.
  const pulses: readonly (readonly [at: number, height: number])[] = [[0, 1], [8191, -0.5], [8192, 0.25], [16_383, 2], [20_000, -1]];
  const signal: Float64Array = new Float64Array(20_001);
  for (const [at, height] of pulses) signal[at] = height;
  const answer: Float64Array = filterBands(signal, bands, RATE);
  assert.equal(answer.length, signal.length + 8192);
  let worst: number = 0;
  for (const [n, value] of answer.entries()) {
    const expected: number = pulses.reduce((sum, [at, height]): number => sum + height * (alone[n - at] ?? 0), 0);
    worst = Math.max(worst, Math.abs(value - expected));
  }
  assert.ok(worst < 1e-9, `${worst}`);
});

test("answers from the first sample and changes a flat loss into a gain alone", (): void => {
  const falling: Float64Array = filterBands(Float64Array.of(1), [{ hz: 500, gain: 1 }, { hz: 4000, gain: 0.05 }], RATE);
  const energy = (samples: Float64Array): number => samples.reduce((sum, value): number => sum + value * value, 0);
  // A filter of linear phase would hold its energy in the middle of its answer.
  assert.ok(energy(falling.slice(0, 48)) > 0.95 * energy(falling));
  const signal: Float64Array = Float64Array.of(0.5, -0.25, 1, 0);
  const flat: Float64Array = filterBands(signal, [{ hz: 1000, gain: 0.25 }], RATE);
  assert.ok(flat.every((value, n): boolean => Math.abs(value - 0.25 * (signal[n] ?? 0)) < 1e-12));
});

test("prepareSoundAbsorption takes the key and filter from one snapshot of each band", (): void => {
  for (const count of [4, 8]) {
    const absorb = prepareSoundAbsorption();
    const signal: Float64Array = Float64Array.of(1, -0.5);
    const plain: IAutoMovieProductionSoundEvent.IPropagation = {
      profile: "outdoors",
      arrivalFrame: 0,
      arrivalTimeSeconds: 0,
      distanceGain: 1,
      highFrequencyGain: null,
      boundary: "carried-across-cut",
      bandGains: Array.from({ length: count }, (_, i) => ({
        hz: 100 * (i + 1),
        gain: 1 / (i + 2),
      })),
    };
    const expected: Float64Array = absorbSound(signal, plain, RATE);
    for (let call: number = 0; call < 2; ++call) {
      const reads = plain.bandGains!.map(() => ({ hz: 0, gain: 0 }));
      const actual: Float64Array = absorb(signal, {
        ...plain,
        bandGains: plain.bandGains!.map(({ hz, gain }, i) => ({
          get hz(): number {
            return ++reads[i]!.hz === 1 ? hz : 2 * hz;
          },
          get gain(): number {
            return ++reads[i]!.gain === 1 ? gain : 0;
          },
        })),
      }, RATE);
      for (const seen of reads) assert.deepEqual(seen, { hz: 1, gain: 1 });
      assert.deepEqual(actual, expected);
    }
  }
});

test("prepareSoundAbsorption reuses exact-match band kernels and rebuilds on 1-ULP, -0, or rate changes", (): void => {
  const base: IFourier = prepareFourier(2 * MINIMUM_PHASE_RING);
  let fftCalls: number = 0;
  const counted: IFourier = {
    size: base.size,
    forward(re: Float64Array, im: Float64Array): void {
      ++fftCalls;
      base.forward(re, im);
    },
    inverse(re: Float64Array, im: Float64Array): void {
      ++fftCalls;
      base.inverse(re, im);
    },
  };
  const absorb = prepareSoundAbsorption(counted);
  const signal1: Float64Array = Float64Array.of(1, -0.5, 0.25, 0.125);
  const signal2: Float64Array = Float64Array.of(0.5, 0.25, -0.75, 0.5);
  const baseProp: IAutoMovieProductionSoundEvent.IPropagation = {
    profile: "outdoors",
    arrivalFrame: 0,
    arrivalTimeSeconds: 0,
    distanceGain: 1,
    highFrequencyGain: null,
    boundary: "carried-across-cut",
  };

  // Non-band propagation performs zero FFTs.
  assert.equal(absorb(signal1, undefined, RATE), signal1);
  absorb(signal1, { ...baseProp, highFrequencyGain: 0.5 }, RATE);
  assert.equal(fftCalls, 0);

  // First bandGains call builds kernel (4 FFTs) + applies overlap-add (2 FFTs) = 6.
  const bandsA: { hz: number; gain: number }[] = [
    { hz: 500, gain: 0.5 },
    { hz: 4000, gain: 0.25 },
  ];
  const out1: Float64Array = absorb(signal1, { ...baseProp, bandGains: bandsA }, RATE);
  assert.equal(fftCalls, 6);

  // Second call with a fresh array of exact equal values reuses the kernel (+2 FFTs only).
  const bandsSame: { hz: number; gain: number }[] = [
    { hz: 500, gain: 0.5 },
    { hz: 4000, gain: 0.25 },
  ];
  const out2: Float64Array = absorb(signal2, { ...baseProp, bandGains: bandsSame }, RATE);
  assert.equal(fftCalls, 8);
  const fresh2: Float64Array = absorbSound(signal2, { ...baseProp, bandGains: bandsSame }, RATE, base);
  for (let i: number = 0; i < out2.length; ++i) assert.ok(Object.is(out2[i], fresh2[i]), `same[${i}]`);

  // Positive control 1: 1-ULP band gain change MUST rebuild kernel (+6 FFTs).
  const bandsUlp: { hz: number; gain: number }[] = [
    { hz: 500, gain: nextFloat64(0.5) },
    { hz: 4000, gain: 0.25 },
  ];
  const outUlp: Float64Array = absorb(signal1, { ...baseProp, bandGains: bandsUlp }, RATE);
  assert.equal(fftCalls, 14);
  const freshUlp: Float64Array = absorbSound(signal1, { ...baseProp, bandGains: bandsUlp }, RATE, base);
  for (let i: number = 0; i < outUlp.length; ++i) assert.ok(Object.is(outUlp[i], freshUlp[i]), `ulp[${i}]`);

  // Positive control 2: +0 vs -0 distinguishes Object.is keys (+6 FFTs each).
  absorb(signal1, { ...baseProp, bandGains: [{ hz: 500, gain: 0 }] }, RATE);
  assert.equal(fftCalls, 20);
  absorb(signal1, { ...baseProp, bandGains: [{ hz: 500, gain: -0 }] }, RATE);
  assert.equal(fftCalls, 26);

  // Positive control 3: sampleRate change rebuilds (+6 FFTs).
  absorb(signal1, { ...baseProp, bandGains: bandsSame }, 44_100);
  assert.equal(fftCalls, 32);

  // Positive control 4: mutating the original bands array in place rebuilds (+6 FFTs).
  bandsA[0]!.gain = 0.75;
  const outMut: Float64Array = absorb(signal1, { ...baseProp, bandGains: bandsA }, RATE);
  assert.equal(fftCalls, 38);
  const fresh1: Float64Array = absorbSound(signal1, { ...baseProp, bandGains: [{ hz: 500, gain: 0.5 }, { hz: 4000, gain: 0.25 }] }, RATE, base);
  const freshMut: Float64Array = absorbSound(signal1, { ...baseProp, bandGains: bandsA }, RATE, base);
  for (let i: number = 0; i < out1.length; ++i) {
    assert.ok(Object.is(out1[i], fresh1[i]), `orig[${i}]`);
    assert.ok(Object.is(outMut[i], freshMut[i]), `mut[${i}]`);
  }
});

test("prepareSoundAbsorption scales one minimum-phase spectrum across proportional distances", (): void => {
  const base: IFourier = prepareFourier(2 * MINIMUM_PHASE_RING);
  let fftCalls: number = 0;
  const counted: IFourier = {
    size: base.size,
    forward(re: Float64Array, im: Float64Array): void {
      ++fftCalls;
      base.forward(re, im);
    },
    inverse(re: Float64Array, im: Float64Array): void {
      ++fftCalls;
      base.inverse(re, im);
    },
  };
  const absorb = prepareSoundAbsorption(counted);
  const signal: Float64Array = Float64Array.of(1, -0.5, 0.25, 0.125);
  const baseProp: IAutoMovieProductionSoundEvent.IPropagation = {
    profile: "outdoors",
    arrivalFrame: 0,
    arrivalTimeSeconds: 0,
    distanceGain: 1,
    highFrequencyGain: null,
    boundary: "carried-across-cut",
  };
  const dbPerMetre: readonly (readonly [hz: number, db: number])[] = [
    [250, -0.02],
    [1000, -0.08],
    [4000, -0.4],
    [8000, -1.2],
  ];
  const bandsAt = (metres: number) =>
    dbPerMetre.map(([hz, db]) => ({ hz, gain: 10 ** ((db * metres) / 20) }));

  // First distance prepares spectrum (2 FFTs) + finalizes (2 FFTs) + applies (2 FFTs) = 6.
  const out5 = absorb(signal, { ...baseProp, bandGains: bandsAt(5) }, RATE);
  assert.equal(fftCalls, 6);

  // Subsequent unclamped proportional distances skip the first 2 FFTs (+4 each instead of +6).
  const out10 = absorb(signal, { ...baseProp, bandGains: bandsAt(10) }, RATE);
  assert.equal(fftCalls, 10);
  const out20 = absorb(signal, { ...baseProp, bandGains: bandsAt(20) }, RATE);
  assert.equal(fftCalls, 14);

  for (const [metres, actual] of [[5, out5], [10, out10], [20, out20]] as const) {
    const fresh = absorbSound(signal, { ...baseProp, bandGains: bandsAt(metres) }, RATE, base);
    let worst: number = 0;
    for (let i: number = 0; i < actual.length; ++i)
      worst = Math.max(worst, Math.abs(actual[i]! - fresh[i]!));
    assert.ok(worst < 1e-12, `${metres} m worst=${worst}`);
  }

  // Positive control: a band clamped at -200 dB falls back to full 4-FFT build (+6 total).
  const clamped = bandsAt(500);
  const outClamped = absorb(signal, { ...baseProp, bandGains: clamped }, RATE);
  assert.equal(fftCalls, 20);
  const freshClamped = absorbSound(signal, { ...baseProp, bandGains: clamped }, RATE, base);
  for (let i: number = 0; i < outClamped.length; ++i)
    assert.ok(Object.is(outClamped[i], freshClamped[i]), `clamped[${i}]`);
});

test("interpolateBandDecibels matches linear log-frequency interpolation across rising, reverse, repeated and clamped queries", (): void => {
  function reference(freqs: Float64Array, levels: Float64Array, hz: number): number {
    const place: number = Math.log2(hz);
    let idx: number = 0;
    while (idx < freqs.length && Math.log2(freqs[idx]!) < place) ++idx;
    if (idx === 0) return levels[0]!;
    if (idx === freqs.length) return levels[freqs.length - 1]!;
    const a: number = Math.log2(freqs[idx - 1]!);
    const b: number = Math.log2(freqs[idx]!);
    return levels[idx - 1]! + ((place - a) / (b - a)) * (levels[idx]! - levels[idx - 1]!);
  }
  for (const count of [8, 16]) {
    const freqs = Float64Array.from({ length: count }, (_, i) => 62.5 * 2 ** (i * 0.5));
    const levels = Float64Array.from({ length: count }, (_, i) => -2 * i - 0.5 * (i % 3));
    const interp = interpolateBandDecibels(freqs, levels);
    // Rising sweep (including clamps below min and above max), repeats, and reverse sweep.
    const queries: number[] = [
      20,
      ...Array.from({ length: count }, (_, i) => 62.5 * 2 ** (i * 0.5 + 0.25)),
      30_000,
      30_000,
      ...Array.from({ length: count }, (_, i) => 62.5 * 2 ** ((count - 1 - i) * 0.5 + 0.1)),
      freqs[0]!,
      freqs[0]!,
      10,
    ];
    for (const hz of queries) {
      const got: number = interp(hz);
      const exp: number = reference(freqs, levels, hz);
      assert.ok(Math.abs(got - exp) < 1e-12, `count=${count} hz=${hz} got=${got} exp=${exp}`);
    }
  }
});
