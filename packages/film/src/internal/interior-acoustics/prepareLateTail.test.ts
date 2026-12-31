import { AutoMovieGeometryBinary64Operations, AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareBandSplit } from "./prepareBandSplit";
import { prepareLateTail } from "./prepareLateTail";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/** Independent reference FDN computing explicit Walsh entry and exit dot products. */
function directLateTail(
  reverberationSeconds: number,
  highBand: { readonly hz: number; readonly reverberationTimeSeconds: number } | undefined,
  sampleRate: number,
  channels: number,
  freeSeconds: number,
  samples: Float32Array,
  outputFrames: number,
  gain: number,
): Float32Array {
  let count: number = 16;
  while (count < 2 * (channels + 1)) count *= 2;
  const invSqrt: number = 1 / Math.sqrt(count);
  const free: number = freeSeconds * sampleRate;
  const lengths: number[] = [];
  function gcd(a: number, b: number): number {
    while (b !== 0) {
      const r: number = a % b;
      a = b;
      b = r;
    }
    return a;
  }
  for (let i: number = 0; i < count; ++i) {
    const wanted: number = Math.round(free * powBinary64(4, i / (count - 1) - 0.5));
    let length: number = Math.max(wanted, (i > 0 ? lengths[i - 1]! : 0) + 1);
    while (lengths.some((prev): boolean => gcd(prev, length) > 1)) ++length;
    lengths.push(length);
  }
  function makeWeights(seconds: number): [Float64Array, Float64Array] {
    const feedback = new Float64Array(count);
    const entry = new Float64Array(count);
    const first: number = lengths[0]!;
    const frames: number = sampleRate * seconds;
    const earliest: number = powBinary64(10, (-3 * first) / frames);
    let squared: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const weight: number = i === 0 ? 1 : powBinary64(10, (-3 * (lengths[i]! - first)) / frames);
      feedback[i] = earliest * weight;
      entry[i] = weight;
      squared += weight * weight;
    }
    const lost: number = 1 - (earliest * earliest * squared) / count;
    const amplitude: number = Math.sqrt((seconds / reverberationSeconds) * lost / (squared * channels));
    for (let i: number = 0; i < count; ++i) entry[i] = entry[i]! * amplitude;
    return [feedback, entry];
  }
  function row(r: number): Float64Array {
    return Float64Array.from({ length: count }, (_, i): number => {
      let sign: number = 1;
      for (let bits: number = r & i; bits !== 0; bits &= bits - 1) sign = -sign;
      return sign;
    });
  }
  const [feedback, entry] = makeWeights(reverberationSeconds);
  const upper = highBand && highBand.reverberationTimeSeconds !== reverberationSeconds
    ? makeWeights(highBand.reverberationTimeSeconds)
    : null;
  const cosine: number = upper === null
    ? 0
    : AutoMovieGeometryMath.cos((2 * Math.PI * Math.min(highBand!.hz, sampleRate / 2)) / sampleRate);
  const entries = Array.from({ length: channels }, (_, c) => row(1 + c));
  const exits = Array.from({ length: channels }, (_, c) => row(count / 2 + c));
  const output = new Float32Array(outputFrames * channels);
  const lines = lengths.map((length) => new Float64Array(length));
  const places = new Int32Array(count);
  const previous = new Float64Array(count);
  const older = new Float64Array(count);
  const state = new Float64Array(count);
  const source = new Float64Array(count);
  const inputFrames: number = samples.length / channels;
  for (let frame: number = 0; frame < outputFrames; ++frame) {
    for (let i: number = 0; i < count; ++i) state[i] = lines[i]![places[i]!]!;
    for (let c: number = 0; c < channels; ++c) {
      let sum: number = 0;
      for (let i: number = 0; i < count; ++i) sum += exits[c]![i]! * state[i]!;
      output[frame * channels + c] = output[frame * channels + c]! + sum * gain;
    }
    for (let half: number = 1; half < count; half *= 2)
      for (let start: number = 0; start < count; start += 2 * half)
        for (let i: number = start; i < start + half; ++i) {
          const a: number = state[i]!;
          const b: number = state[i + half]!;
          state[i] = a + b;
          state[i + half] = b - a;
        }
    for (let i: number = 0; i < count; ++i) state[i] = state[i]! * invSqrt;
    source.fill(0);
    if (frame < inputFrames) {
      for (let c: number = 0; c < channels; ++c) {
        const s: number = samples[frame * channels + c]!;
        for (let i: number = 0; i < count; ++i) source[i] = source[i]! + entries[c]![i]! * s;
      }
    }
    for (let i: number = 0; i < count; ++i) {
      const place: number = places[i]!;
      const lower: number = feedback[i]! * state[i]! + entry[i]! * source[i]!;
      if (upper === null) lines[i]![place] = lower;
      else {
        const higher: number = upper[0][i]! * state[i]! + upper[1][i]! * source[i]!;
        const shifted: number = older[i]! - cosine * previous[i]!;
        older[i] = previous[i]! + cosine * shifted;
        previous[i] = (lower - higher) / 2;
        lines[i]![place] = (lower + higher) / 2 + shifted;
      }
      places[i] = place + 1 === lengths[i] ? 0 : place + 1;
    }
  }
  return output;
}

describe("prepareLateTail Walsh exit and periodic entry transform", (): void => {
  test("matches the explicit Walsh-row FDN for mono, stereo, two-band and 6-channel tails", (): void => {
    const rate: number = 8000;
    const freeSeconds: number = 0.004;
    const outputFrames: number = 320;
    const cases = [
      { channels: 1, bands: undefined },
      { channels: 2, bands: undefined },
      { channels: 2, bands: [{ hz: 250, reverberationTimeSeconds: 0.2 }, { hz: 2000, reverberationTimeSeconds: 0.08 }] },
      { channels: 6, bands: undefined },
    ] as const;

    for (const { channels, bands } of cases) {
      const inputFrames: number = 12;
      const samples = Float32Array.from(
        { length: inputFrames * channels },
        (_, i): number => Math.sin(0.37 * i + 1) * 0.5,
      );
      const tail = prepareLateTail(0.2, bands, rate, channels, freeSeconds);
      const actual = new Float32Array(outputFrames * channels);
      tail.add(samples, 0, inputFrames - 1, actual, 0.75);
      const expected = directLateTail(
        0.2,
        bands ? bands[1] : undefined,
        rate,
        channels,
        freeSeconds,
        samples,
        outputFrames,
        0.75,
      );
      let worst: number = 0;
      for (let i: number = 0; i < actual.length; ++i)
        worst = Math.max(worst, Math.abs(actual[i]! - expected[i]!));
      // Output is Float32Array; transform reorganization differs at most by 2 ULPs of float32.
      assert.ok(worst <= 1e-6, `${channels}ch bands=${Boolean(bands)} worst=${worst}`);

      // Positive control: altering one channel input changes the rendered tail.
      const perturbed = samples.slice();
      perturbed[channels - 1] = perturbed[channels - 1]! + 0.5;
      const changed = new Float32Array(outputFrames * channels);
      tail.add(perturbed, 0, inputFrames - 1, changed, 0.75);
      assert.ok(changed.some((v, i): boolean => v !== actual[i]), `${channels}ch control changed`);
    }
  });

  test("prepareBandSplit reuses groups for non-adjacent repeated decay times and stops at Nyquist", (): void => {
    for (const count of [8, 16]) {
      // Alternating decay times [0.2, 0.5, ...] below Nyquist, then a band whose crossover with 22 kHz exceeds 24 kHz.
      const bands = [
        ...Array.from({ length: count }, (_, i) => ({
          hz: 125 * 2 ** (i * 0.35),
          reverberationTimeSeconds: i % 2 === 0 ? 0.2 : 0.5,
        })),
        { hz: 22_000, reverberationTimeSeconds: 0.2 },
        { hz: 30_000, reverberationTimeSeconds: 0.9 },
      ];
      const split = prepareBandSplit(bands, 48_000);
      // Only the two distinct below-Nyquist decay times are grouped; crossover sqrt(22000*30000) >= 24000 skips 0.9 s.
      assert.deepEqual(split.times, [0.2, 0.5]);
      // Full impulse energy over split.ring samples across summed allpass bands equals 1.
      const step = split.open(1);
      const impulse = Float32Array.of(1);
      let energy: number = 0;
      for (let n: number = 0; n < split.ring; ++n) {
        const out = step(impulse, n === 0 ? 0 : null);
        const sum: number = out[0]![0]! + out[1]![0]!;
        energy += sum * sum;
      }
      assert.ok(Math.abs(energy - 1) < 1e-6, `allpass energy=${energy}`);
    }
  });
});
