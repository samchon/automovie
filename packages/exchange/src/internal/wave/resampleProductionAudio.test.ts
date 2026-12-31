import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import { createDialogueReceiptFixture } from "../test/engine/createDialogueReceiptFixture";
import { RESAMPLE_KERNEL } from "./RESAMPLE_KERNEL";
import { RESAMPLE_ZERO_CROSSINGS } from "./RESAMPLE_ZERO_CROSSINGS";
import { resampleProductionAudio } from "./resampleProductionAudio";
import { resampleProductionChannels } from "./resampleProductionChannels";

test("keeps both doubled-rate phases symmetric about an isolated impulse", (): void => {
  const source: Float32Array = new Float32Array(100);
  source[40] = 1;
  const output: Float32Array = resampleProductionAudio(source, 16000, 32000);
  assert.equal(output.length, 200);
  // The sinc and its window are both one at zero; only the cutoff gain acts.
  assert.equal(output[80], Math.fround(0.9));
  assert.equal(output[79], output[81]);
  assert.equal(output[78], output[82]);
  assert.ok(output[81]! > 0 && output[81]! < output[80]!);
  assert.equal(output[0], 0);
  source[40] = 0;
  assert.equal(output[80], Math.fround(0.9));
});

test("keeps symmetric half-sample phases where the position products exceed 2^53", (): void => {
  // 199 × (2^52 − 1) is past 2^53; doubling still places output i at i / 2.
  const from: number = 2 ** 52 - 1;
  const source: Float32Array = new Float32Array(100);
  source[40] = 1;
  const output: Float32Array = resampleProductionAudio(source, from, 2 * from);
  assert.equal(output.length, 200);
  assert.equal(output[80], Math.fround(0.9));
  assert.equal(output[79], output[81]);
  assert.equal(output[78], output[82]);
});

test("treats samples outside the source as zero at both edges", (): void => {
  // Impulses on the first and last samples: each edge sees only zeros beyond it.
  const source: Float32Array = new Float32Array(80);
  source[0] = 0.5;
  source[79] = 0.5;
  const output: Float32Array = resampleProductionAudio(source, 24_000, 48_000);
  const last: number = 2 * 79;
  assert.equal(output.length, 160);
  // An integral position takes the impulse times the 0.9 cutoff gain.
  assert.ok(nclose(output[0]!, 0.45, 2e-8));
  assert.ok(nclose(output[last]!, 0.45, 2e-8));
  // Between the two impulses the response mirrors through both phases.
  for (let index: number = 0; index <= last; ++index)
    assert.ok(nclose(output[index]!, output[last - index]!, 1e-8), `mirror at ${index}`);
  assert.ok(output[1]! > 0 && output[1]! < output[0]!);
  assert.ok(nclose(output[1]!, output[last + 1]!, 1e-8));
});

test("suppresses images above the source Nyquist frequency when doubling the rate", (): void => {
  const tone: Float32Array = Float32Array.from(
    { length: 24_000 },
    (_: unknown, index: number): number => 0.5 * Math.sin((2 * Math.PI * 10_000 * index) / 24_000),
  );
  const first: Float32Array = resampleProductionAudio(tone, 24_000, 48_000);
  const second: Float32Array = resampleProductionAudio(tone, 24_000, 48_000);
  assert.equal(first.length, 48_000);
  assert.ok(first.every((sample: number, index: number): boolean => sample === second[index]));

  // A Blackman-Harris window away from the edges, where the filter sees zeros outside.
  const size: number = 8192;
  const start: number = (first.length - size) / 2;
  const windowed: Float64Array = Float64Array.from({ length: size }, (_: unknown, n: number): number => {
    const phase: number = (2 * Math.PI * n) / (size - 1);
    return (
      first[start + n]! *
      (0.35875 - 0.48829 * Math.cos(phase) + 0.14128 * Math.cos(2 * phase) - 0.01168 * Math.cos(3 * phase))
    );
  });
  function magnitude(frequency: number): number {
    let re: number = 0;
    let im: number = 0;
    for (let n: number = 0; n < size; ++n) {
      const angle: number = (-2 * Math.PI * frequency * n) / 48_000;
      re += windowed[n]! * Math.cos(angle);
      im += windowed[n]! * Math.sin(angle);
    }
    return Math.hypot(re, im);
  }
  const bin: number = 48_000 / size;
  let peak: number = 0;
  for (let frequency: number = 9_900; frequency <= 10_100; frequency += bin / 4)
    peak = Math.max(peak, magnitude(frequency));
  let image: number = 0;
  for (let k: number = Math.ceil(12_000 / bin); k * bin < 24_000; ++k) image = Math.max(image, magnitude(k * bin));
  // The Kaiser design targets 80 dB; no component above 12 kHz comes within 60 dB of the tone.
  assert.ok(20 * Math.log10(image / peak) <= -60);
});

test("rounds a very short decimated source down to zero output frames", (): void => {
  assert.deepEqual(
    resampleProductionAudio(Float32Array.of(1), 48000, 16000),
    new Float32Array(0),
  );
});

test("rounds duration on the correct side of a half frame at safe-integer rates", (): void => {
  const input: Float32Array = new Float32Array(5);
  // The lower rate is (from - 1) / 2. Five frames therefore end just
  // below 2.5, even when the floating-point product rounds up to the tie.
  const from: number = Number.MAX_SAFE_INTEGER;
  const lower: number = (from - 1) / 2;
  assert.equal(resampleProductionAudio(input, from, lower).length, 2);
  assert.equal(resampleProductionAudio(input, 48_000, 24_000).length, 3);
  assert.equal(resampleProductionAudio(input, from, lower + 1).length, 3);
});

test("aligns opposite impulses across a full cycle of coprime rates", (): void => {
  // One second separates the impulses. The first and last phases have
  // different edge clipping, but both impulses have the same right wing.
  const source: Float32Array = new Float32Array(2 * 47_999);
  source[0] = 1;
  source[47_999] = -1;
  const output: Float32Array = resampleProductionAudio(source, 47_999, 48_000);
  assert.equal(output.length, 96_000);
  // Half a Float32 step near the peak gain of 0.9.
  const tolerance: number = 2 ** -25;
  assert.ok(nclose(output[0]!, 0.9, tolerance));
  for (let i: number = 0; i < 48_000; ++i) {
    const distance: number = Math.min(i, 48_000 - i);
    const expected: number = i < 24_000 ? -output[48_000 + i]! : output[48_000 + distance]!;
    assert.ok(nclose(output[i]!, expected, tolerance), `impulse at ${i}`);
  }
});

test("preserves passband timing and rejects aliases on fractional decimation", (): void => {
  // 20 kHz folds to 12 kHz at 32 kHz. The existing 60 dB rejection
  // requirement bounds the residual by 0.001 of the input amplitude.
  for (const frequency of [2_000, 20_000]) {
    const source: Float32Array = Float32Array.from(
      { length: 1_536 },
      (_: unknown, i: number): number => Math.sin((2 * Math.PI * frequency * i) / 48_000),
    );
    const output: Float32Array = resampleProductionAudio(source, 48_000, 32_000);
    assert.equal(output.length, 1_024);
    // The middle half is beyond the filter support at both ends.
    for (let i: number = 256; i < 768; ++i) {
      const expected: number =
        frequency === 2_000 ? Math.sin((2 * Math.PI * i) / 16) : 0;
      assert.ok(nclose(output[i]!, expected, 1e-3), `${frequency} Hz at ${i}`);
    }
  }
});

test("keeps the shared output bit-exact when one input is extended by zero", (): void => {
  // The filter treats positions outside the source as zero, so adding a zero
  // changes the output duration without changing the sum at a shared time.
  const shortSource: Float32Array = new Float32Array(72);
  const extendedSource: Float32Array = new Float32Array(73);
  for (let i: number = 0; i < 36; ++i) {
    const value: number = Math.fround(
      Math.sin((i + 1) * 0.7) * 0.6 + (i % 3 === 0 ? -0.25 : 0.125),
    );
    shortSource[i] = value;
    extendedSource[i] = value;
  }
  const shortSnapshot: Float32Array = shortSource.slice();
  const extendedSnapshot: Float32Array = extendedSource.slice();

  const shortOut: Float32Array = resampleProductionAudio(shortSource, 24_000, 48_000);
  const extendedOut: Float32Array = resampleProductionAudio(extendedSource, 24_000, 48_000);
  assert.equal(shortOut.length, 144);
  assert.equal(extendedOut.length, 146);
  for (let i: number = 0; i < shortOut.length; ++i)
    assert.ok(
      Object.is(extendedOut[i], shortOut[i]),
      `sample ${i}: extended=${extendedOut[i]} vs short=${shortOut[i]}`,
    );

  assert.deepEqual(shortSource, shortSnapshot);
  assert.deepEqual(extendedSource, extendedSnapshot);

  // Downsampling (2:1) and fractional upsampling (44.1 -> 48 kHz) preserve interior DC gain = 1.
  const dc: Float32Array = new Float32Array(300).fill(0.5);
  const down: Float32Array = resampleProductionAudio(dc, 48_000, 24_000);
  const frac: Float32Array = resampleProductionAudio(dc, 44_100, 48_000);
  assert.equal(down.length, 150);
  assert.equal(frac.length, Math.round((300 * 48_000) / 44_100));
  assert.ok(nclose(down[75]!, 0.5, 1e-4), `down interior DC=${down[75]}`);
  assert.ok(nclose(frac[160]!, 0.5, 1e-4), `frac interior DC=${frac[160]}`);
});

test("resampleProductionChannels matches single-channel output bit-identically and shares every polyphase row across channels", (): void => {
  const channelCount: number = 6;
  const makeChannels = (len: number): Float32Array[] =>
    Array.from({ length: channelCount }, (_, ch): Float32Array =>
      Float32Array.from({ length: len }, (__, i): number =>
        Math.fround(0.4 * Math.sin((i + 1) * (0.17 * (ch + 1))) + (i % (ch + 2) === 0 ? -0.15 : 0.05)),
      ),
    );

  // Parity across fractional up, fractional down, short single-use phases, and zero-length output.
  for (const [len, from, to] of [
    [256, 44_100, 48_000],
    [256, 48_000, 32_000],
    [40, 47_999, 48_000],
    [1, 48_000, 16_000],
  ] as const) {
    const inputs: Float32Array[] = makeChannels(len);
    const shared: Float32Array[] = resampleProductionChannels(inputs, from, to, RESAMPLE_KERNEL);
    assert.equal(shared.length, channelCount);
    for (let ch: number = 0; ch < channelCount; ++ch) {
      const single: Float32Array = resampleProductionAudio(inputs[ch]!, from, to);
      assert.equal(shared[ch]!.length, single.length);
      for (let i: number = 0; i < single.length; ++i)
        assert.ok(
          Object.is(shared[ch]![i], single[i]),
          `${from}->${to} ch=${ch} i=${i}: ${shared[ch]![i]} vs ${single[i]}`,
        );
    }
  }

  // Each polyphase tap interpolates between two neighbouring table entries.
  // A channel-by-channel convolution reads the table again for each channel.
  for (const length of [256, 512]) {
    const channels = makeChannels(length);
    let reads: number = 0;
    const table = new Proxy(RESAMPLE_KERNEL, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const limit: number = 2 * 160 * (2 * Math.ceil(RESAMPLE_ZERO_CROSSINGS / 0.9) + 1);
    const shared = resampleProductionChannels(channels, 44_100, 48_000, table);
    assert.ok(reads <= limit, `${length} frames used ${reads} kernel entries`);
    reads = 0;
    const separate = channels.map((channel) =>
      resampleProductionChannels([channel], 44_100, 48_000, table)[0]!,
    );
    assert.ok(reads > limit, "independent channels must exceed the shared tap budget");
    assert.deepEqual(shared, separate);
  }
});

test("RESAMPLE_KERNEL matches direct Kaiser-sinc within 1e-13 and mirrors symmetric half-sample phases", (): void => {
  const density: number = 512;
  const beta: number = 0.1102 * (80 - 8.7);
  const i0 = (x: number): number => {
    const half: number = x / 2;
    let term: number = 1;
    let sum: number = 1;
    for (let k: number = 1; k < 40; ++k) {
      term *= (half / k) * (half / k);
      sum += term;
      if (term <= sum * 1e-16) break;
    }
    return sum;
  };
  const norm: number = i0(beta);
  let maxErr: number = 0;
  for (let index: number = 0; index < RESAMPLE_KERNEL.length; ++index) {
    const u: number = index / density;
    const sinc: number = u === 0 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u);
    const ratio: number = u / RESAMPLE_ZERO_CROSSINGS;
    const expected: number =
      (sinc * i0(beta * Math.sqrt(Math.max(0, 1 - ratio * ratio)))) / norm;
    maxErr = Math.max(maxErr, Math.abs(RESAMPLE_KERNEL[index]! - expected));
    if (index > 0 && index % density === 0)
      assert.equal(RESAMPLE_KERNEL[index], 0);
  }
  assert.ok(maxErr < 1e-13, `maxErr=${maxErr}`);

  // Startup table size is tracked separately from per-call reads:
  // RESAMPLE_KERNEL holds 12 * 512 + 1 = 6145 entries initialized once at module load.
  assert.equal(RESAMPLE_KERNEL.length, RESAMPLE_ZERO_CROSSINGS * density + 1);

  // Previous direct-table kernel built with Math.sin(Math.PI * u) on the same 512-per-crossing grid.
  const prevDirectKernel: Float64Array = new Float64Array(RESAMPLE_KERNEL.length);
  prevDirectKernel[0] = 1;
  for (let index: number = 1; index < prevDirectKernel.length; ++index) {
    const u: number = index / density;
    const sinc: number = Math.sin(Math.PI * u) / (Math.PI * u);
    const ratio: number = u / RESAMPLE_ZERO_CROSSINGS;
    prevDirectKernel[index] =
      (sinc * i0(beta * Math.sqrt(Math.max(0, 1 - ratio * ratio)))) / norm;
  }

  // 48 -> 96 kHz has phases 0 and 1/2: mirroring halves per-call kernelWeight reads
  // (from 143*2 = 286 down to 72*2 = 144 entries on a 128-sample buffer)
  // while keeping bit-exact output against unmirrored per-sample convolution on the same table.
  const source: Float32Array = Float32Array.from({ length: 128 }, (_, i): number =>
    Math.fround(0.5 * Math.sin(i * 0.31) - 0.25 * Math.cos(i * 0.17)),
  );
  let symReads: number = 0;
  const trackedKernel = new Proxy(RESAMPLE_KERNEL, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++symReads;
      return Reflect.get(target, key);
    },
  });
  const doubled: Float32Array = resampleProductionChannels(
    [source],
    48_000,
    96_000,
    trackedKernel,
  )[0]!;
  assert.ok(symReads <= 144, `expected <= 144 mirrored kernel reads, got ${symReads}`);

  // Unmirrored reference on the same 128-sample 48 -> 96 kHz buffer reads 286 table entries
  // (failing the <= 144 mirrored budget) while producing bit-identical PCM.
  let unmirroredReads: number = 0;
  const scale: number = 0.9;
  const reach: number = Math.ceil(RESAMPLE_ZERO_CROSSINGS / scale);
  const directPhaseReads = (k: Float64Array, fraction: number, firstOff: number, maxOff: number): Float64Array => {
    const row: number[] = [];
    for (let off: number = firstOff; off <= maxOff; ++off) {
      const dist: number = Math.abs(fraction - off) * scale;
      if (dist >= RESAMPLE_ZERO_CROSSINGS) continue;
      const at: number = dist * density;
      const entry: number = Math.floor(at);
      const left: number = k[entry]!;
      const right: number = k[entry + 1]!;
      unmirroredReads += 2;
      row.push(left + (at - entry) * (right - left));
    }
    return Float64Array.from(row);
  };
  directPhaseReads(RESAMPLE_KERNEL, 0, -reach, reach);
  directPhaseReads(RESAMPLE_KERNEL, 0.5, -reach, reach);
  assert.equal(unmirroredReads, 286, `expected 286 unmirrored reads, got ${unmirroredReads}`);
  for (let out: number = 0; out < doubled.length; ++out) {
    const centre: number = Math.floor(out / 2);
    const fraction: number = (out % 2) / 2;
    let sum: number = 0;
    for (
      let offset: number = Math.max(-reach, -centre);
      offset <= Math.min(reach, source.length - 1 - centre);
      ++offset
    ) {
      const distance: number = Math.abs(fraction - offset) * scale;
      if (distance >= RESAMPLE_ZERO_CROSSINGS) continue;
      const at: number = distance * density;
      const entry: number = Math.floor(at);
      const left: number = RESAMPLE_KERNEL[entry]!;
      const weight: number = left + (at - entry) * (RESAMPLE_KERNEL[entry + 1]! - left);
      sum += source[centre + offset]! * weight;
    }
    assert.ok(Object.is(doubled[out], Math.fround(sum * scale)), `out[${out}]`);
  }

  // Independent continuous (un-tabulated) Kaiser-sinc oracle.
  // The 512-interval linear interpolation table has max interpolation error
  // (1/8) * (1/512)^2 * |k''(0)| ~= 1.7e-6 per tap, well within half a 16-bit PCM LSB
  // (1 / 65536 ~= 1.53e-5) and below the -80 dB Kaiser stopband (1e-4).
  const CONTINUOUS_SIGNAL_BUDGET: number = 2e-6;
  const TABLE_PARITY_ULP_BUDGET: number = 2 ** -24; // <= 1 Float32 ULP at unit full scale
  const directOracle = (src: Float32Array, fromRate: number, toRate: number): Float32Array => {
    const outLen: number = Math.round((src.length * toRate) / fromRate);
    const out: Float32Array = new Float32Array(outLen);
    const s: number = Math.min(1, toRate / fromRate) * 0.9;
    const r: number = Math.ceil(RESAMPLE_ZERO_CROSSINGS / s);
    for (let i: number = 0; i < outLen; ++i) {
      const pos: number = (i * fromRate) / toRate;
      const center: number = Math.floor(pos);
      const frac: number = pos - center;
      let acc: number = 0;
      for (
        let off: number = Math.max(-r, -center);
        off <= Math.min(r, src.length - 1 - center);
        ++off
      ) {
        const dist: number = Math.abs(frac - off) * s;
        if (dist >= RESAMPLE_ZERO_CROSSINGS) continue;
        const sinc: number = dist === 0 ? 1 : Math.sin(Math.PI * dist) / (Math.PI * dist);
        const ratio: number = dist / RESAMPLE_ZERO_CROSSINGS;
        const w: number = (sinc * i0(beta * Math.sqrt(Math.max(0, 1 - ratio * ratio)))) / norm;
        acc += src[center + off]! * w;
      }
      out[i] = Math.fround(acc * s);
    }
    return out;
  };

  // Positive control: 48 -> 144 kHz has asymmetric phases 1/3 and 2/3, so reads exceed mirrored 144.
  let asymReads: number = 0;
  const asymKernel = new Proxy(RESAMPLE_KERNEL, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++asymReads;
      return Reflect.get(target, key);
    },
  });
  const tripled: Float32Array = resampleProductionChannels([source], 48_000, 144_000, asymKernel)[0]!;
  assert.ok(asymReads > symReads, `asymmetric reads ${asymReads} should exceed symmetric ${symReads}`);
  const prevTripled: Float32Array = resampleProductionChannels([source], 48_000, 144_000, prevDirectKernel)[0]!;
  const expectedTripled: Float32Array = directOracle(source, 48_000, 144_000);
  assert.equal(tripled.length, expectedTripled.length);
  for (let i: number = 0; i < tripled.length; ++i) {
    assert.ok(Math.abs(tripled[i]! - prevTripled[i]!) <= TABLE_PARITY_ULP_BUDGET, `prevTripled[${i}]`);
    assert.ok(Math.abs(tripled[i]! - expectedTripled[i]!) <= CONTINUOUS_SIGNAL_BUDGET, `tripled[${i}]`);
  }

  // Unit impulse at input 10 at 48 -> 96 kHz: output 0 sits at integer zero crossing distance 9.
  // The previous Math.sin(9*PI) table leaves a nonzero Float32 residual (~3.5e-17),
  // whereas quarter-wave RESAMPLE_KERNEL supplies exact 0; the entire impulse matches within 1 ULP.
  const impulse = new Float32Array(32);
  impulse[10] = 1;
  const impulseOut = resampleProductionChannels([impulse], 48_000, 96_000, RESAMPLE_KERNEL)[0]!;
  const prevImpulseOut = resampleProductionChannels([impulse], 48_000, 96_000, prevDirectKernel)[0]!;
  const contImpulseOut = directOracle(impulse, 48_000, 96_000);
  assert.equal(impulseOut[0], 0);
  assert.notEqual(prevImpulseOut[0], 0);
  assert.ok(Math.abs(prevImpulseOut[0]!) < 1e-15, `prevImpulseOut[0]=${prevImpulseOut[0]}`);
  assert.equal(impulseOut[20], Math.fround(0.9));
  for (let i: number = 0; i < impulseOut.length; ++i) {
    assert.ok(Math.abs(impulseOut[i]! - prevImpulseOut[i]!) <= TABLE_PARITY_ULP_BUDGET, `prevImpulse[${i}]`);
    assert.ok(Math.abs(impulseOut[i]! - contImpulseOut[i]!) <= CONTINUOUS_SIGNAL_BUDGET, `contImpulse[${i}]`);
  }

  // Cropped rows missing partners (len=6), stereo, downsampling (96->48, 48->32), and N=128/256.
  const cropped: Float32Array = Float32Array.of(0.3, -0.4, 0.5, -0.2, 0.1, 0.6);
  const croppedOut = resampleProductionChannels([cropped], 48_000, 96_000, RESAMPLE_KERNEL)[0]!;
  const prevCropped = resampleProductionChannels([cropped], 48_000, 96_000, prevDirectKernel)[0]!;
  const croppedRef = directOracle(cropped, 48_000, 96_000);
  for (let i: number = 0; i < croppedOut.length; ++i) {
    assert.ok(Math.abs(croppedOut[i]! - prevCropped[i]!) <= TABLE_PARITY_ULP_BUDGET, `prevCropped[${i}]`);
    assert.ok(Math.abs(croppedOut[i]! - croppedRef[i]!) <= CONTINUOUS_SIGNAL_BUDGET, `cropped[${i}]`);
  }

  for (const [len, fromRate, toRate] of [
    [128, 96_000, 48_000],
    [128, 48_000, 32_000],
    [256, 48_000, 96_000],
  ] as const) {
    const left: Float32Array = Float32Array.from({ length: len }, (_, i): number =>
      Math.fround(0.4 * Math.sin(i * 0.23) + 0.15 * Math.cos(i * 0.41)),
    );
    const right: Float32Array = Float32Array.from({ length: len }, (_, i): number =>
      Math.fround(-0.3 * Math.cos(i * 0.19) + 0.2 * Math.sin(i * 0.37)),
    );
    let readsN: number = 0;
    const proxyN = new Proxy(RESAMPLE_KERNEL, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++readsN;
        return Reflect.get(target, key);
      },
    });
    const stereo = resampleProductionChannels([left, right], fromRate, toRate, proxyN);
    const prevStereo = resampleProductionChannels([left, right], fromRate, toRate, prevDirectKernel);
    if (fromRate === 48_000 && toRate === 96_000)
      assert.ok(readsN <= 144, `doubled length ${len} reads=${readsN}`);
    for (const [ch, chan] of [left, right].entries()) {
      const ref = directOracle(chan, fromRate, toRate);
      assert.equal(stereo[ch]!.length, ref.length);
      for (let i: number = 0; i < ref.length; ++i) {
        assert.ok(
          Math.abs(stereo[ch]![i]! - prevStereo[ch]![i]!) <= TABLE_PARITY_ULP_BUDGET,
          `prev ${fromRate}->${toRate} ch=${ch}[${i}]`,
        );
        assert.ok(
          Math.abs(stereo[ch]![i]! - ref[i]!) <= CONTINUOUS_SIGNAL_BUDGET,
          `${fromRate}->${toRate} ch=${ch}[${i}]`,
        );
      }
    }
  }
});

test("admitReceipt and prepareAudio skip resampling taps at equal rates on 256 and 512 frame impulses (#8581)", (): void => {
  const beta: number = 0.1102 * (80 - 8.7);
  const i0 = (x: number): number => {
    const half: number = x / 2;
    let term: number = 1;
    let sum: number = 1;
    for (let k: number = 1; k < 40; ++k) {
      term *= (half / k) * (half / k);
      sum += term;
      if (term <= sum * 1e-16) break;
    }
    return sum;
  };
  const norm: number = i0(beta);
  const continuousOracle = (
    src: Float32Array,
    fromRate: number,
    toRate: number,
  ): Float32Array => {
    const outLen: number = Math.round((src.length * toRate) / fromRate);
    const out: Float32Array = new Float32Array(outLen);
    const s: number = Math.min(1, toRate / fromRate) * 0.9;
    const r: number = Math.ceil(RESAMPLE_ZERO_CROSSINGS / s);
    for (let i: number = 0; i < outLen; ++i) {
      const pos: number = (i * fromRate) / toRate;
      const center: number = Math.floor(pos);
      const frac: number = pos - center;
      let acc: number = 0;
      for (
        let off: number = Math.max(-r, -center);
        off <= Math.min(r, src.length - 1 - center);
        ++off
      ) {
        const dist: number = Math.abs(frac - off) * s;
        if (dist >= RESAMPLE_ZERO_CROSSINGS) continue;
        const sinc: number =
          dist === 0 ? 1 : Math.sin(Math.PI * dist) / (Math.PI * dist);
        const ratio: number = dist / RESAMPLE_ZERO_CROSSINGS;
        const w: number =
          (sinc * i0(beta * Math.sqrt(Math.max(0, 1 - ratio * ratio)))) / norm;
        acc += src[center + off]! * w;
      }
      out[i] = Math.fround(acc * s);
    }
    return out;
  };

  const impulseIndex: number = 64;
  const tapCountsMismatch: number[] = [];
  const tapCountsDiscarded: number[] = [];

  for (const length of [256, 512]) {
    const impulse: Float32Array = new Float32Array(length);
    impulse[1] = -0;
    impulse[impulseIndex] = 1;
    const fixture = createDialogueReceiptFixture({
      line: "impulse_line",
      text: "Impulse check.",
      samples: impulse,
      sampleRate: 24_000,
    });

    // 1. Direct preparation and public receipt admission at equal rate (24 kHz -> 24 kHz):
    //    no extra typed-array copy between decode and prepared output, exact 1.0 peak and -0 parity.
    let headerReads: number = 0;
    const trackedPcm: Uint8Array = new Proxy(fixture.pcm, {
      get(target: Uint8Array, prop: string | symbol): unknown {
        if (prop === "0") ++headerReads;
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const preparedEqual: AutoMovieIngestAudio.IPreparedAudio =
      AutoMovieIngestAudio.prepareAudio({
        path: "impulse.wav",
        bytes: trackedPcm,
        sampleRate: 24_000,
      });
    assert.equal(headerReads, 1);
    assert.equal(preparedEqual.audio, preparedEqual.native);
    assert.equal(preparedEqual.audio.samples, preparedEqual.native.samples);
    assert.equal(preparedEqual.audio.processing.kind, "copy");
    assert.equal(preparedEqual.audio.samples.length, length);
    for (let i: number = 0; i < length; ++i)
      assert.ok(
        Object.is(preparedEqual.audio.samples[i], impulse[i]),
        `equal prepared[${length}][${i}]`,
      );

    // Reusing prepared equal-rate audio performs zero sample tap reads.
    let reuseSampleReads: number = 0;
    const watchedPrepared: AutoMovieIngestAudio.IPreparedAudio = {
      ...preparedEqual,
      audio: {
        ...preparedEqual.audio,
        samples: new Proxy(preparedEqual.audio.samples, {
          get(target: Float32Array, prop: string | symbol): unknown {
            if (typeof prop === "string" && /^\d+$/u.test(prop))
              ++reuseSampleReads;
            const value: unknown = Reflect.get(target, prop, target);
            return typeof value === "function" ? value.bind(target) : value;
          },
        }),
      },
    };
    const reused: AutoMovieIngestAudio.IAdmission =
      AutoMovieIngestAudio.admitPreparedReceipt({
        line: { id: "impulse_line", text: "Impulse check." },
        prepared: watchedPrepared,
        receipt: fixture.receiptBytes,
      });
    assert.equal(reuseSampleReads, 0);
    assert.equal(reused.findings, undefined);
    assert.equal(reused.audio.processing.kind, "copy");

    // Public admitReceipt at equal rate preserves exact 1.0 peak and -0 (unlike 0.9 resampled peak).
    const admittedEqual: AutoMovieIngestAudio.IAdmission =
      AutoMovieIngestAudio.admitReceipt({
        line: { id: "impulse_line", text: "Impulse check." },
        pcmPath: "impulse.wav",
        pcm: fixture.pcm,
        receiptPath: "impulse.json",
        receipt: fixture.receiptBytes,
        sampleRate: 24_000,
      });
    assert.equal(admittedEqual.findings, undefined);
    assert.equal(admittedEqual.audio.processing.kind, "copy");
    assert.equal(admittedEqual.audio.samples[impulseIndex], 1);
    assert.ok(Object.is(admittedEqual.audio.samples[1], -0));

    // Peak live sample buffer budget via decodeSound proves exact 1 buffer (length * 4 bytes) at
    // equal rate and 3x live bytes when resampling 24 kHz -> 48 kHz.
    assert.equal(
      AutoMovieIngestAudio.decodeSound({
        path: "impulse.wav",
        bytes: fixture.pcm,
        sampleRate: 24_000,
        maxBytes: length * 4,
      }).channels[0]![impulseIndex],
      1,
    );
    assert.throws(
      (): unknown =>
        AutoMovieIngestAudio.decodeSound({
          path: "impulse.wav",
          bytes: fixture.pcm,
          sampleRate: 24_000,
          maxBytes: length * 4 - 1,
        }),
      /\[maxBytes\]/u,
    );
    assert.throws(
      (): unknown =>
        AutoMovieIngestAudio.decodeSound({
          path: "impulse.wav",
          bytes: fixture.pcm,
          sampleRate: 48_000,
          maxBytes: length * 4,
        }),
      /\[maxBytes\]/u,
    );

    // 2. Real tap and kernel work counts at mismatched rate (24 kHz -> 48 kHz) via input Proxies.
    let mismatchSourceTaps: number = 0;
    let mismatchKernelReads: number = 0;
    const trackedSource: Float32Array = new Proxy(impulse, {
      get(target: Float32Array, prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop))
          ++mismatchSourceTaps;
        return Reflect.get(target, prop, target);
      },
    });
    const trackedKernel: Float64Array = new Proxy(RESAMPLE_KERNEL, {
      get(target: Float64Array, prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop))
          ++mismatchKernelReads;
        return Reflect.get(target, prop, target);
      },
    });
    const resampledDirect: Float32Array = resampleProductionChannels(
      [trackedSource],
      24_000,
      48_000,
      trackedKernel,
    )[0]!;
    const reach: number = Math.ceil(RESAMPLE_ZERO_CROSSINGS / 0.9);
    assert.ok(
      mismatchSourceTaps > 0 &&
        mismatchSourceTaps <= 2 * length * (2 * reach + 1),
      `mismatchSourceTaps=${mismatchSourceTaps}`,
    );
    assert.ok(
      mismatchKernelReads > 0 && mismatchKernelReads <= 144,
      `mismatchKernelReads=${mismatchKernelReads}`,
    );
    tapCountsMismatch.push(mismatchSourceTaps);

    // Mismatched public admitReceipt matches direct resampler bit-identically and independent
    // continuous Kaiser-sinc reference within 2e-6 (peak 0.9 at 2 * impulseIndex, symmetric wings).
    const admittedMismatch: AutoMovieIngestAudio.IAdmission =
      AutoMovieIngestAudio.admitReceipt({
        line: { id: "impulse_line", text: "Impulse check." },
        pcmPath: "impulse.wav",
        pcm: fixture.pcm,
        receiptPath: "impulse.json",
        receipt: fixture.receiptBytes,
        sampleRate: 48_000,
      });
    assert.equal(admittedMismatch.findings, undefined);
    assert.equal(admittedMismatch.audio.processing.kind, "resample");
    assert.equal(admittedMismatch.audio.samples.length, length * 2);
    assert.equal(
      admittedMismatch.audio.samples[impulseIndex * 2],
      Math.fround(0.9),
    );
    assert.equal(
      admittedMismatch.audio.samples[impulseIndex * 2 - 1],
      admittedMismatch.audio.samples[impulseIndex * 2 + 1],
    );
    const oracle: Float32Array = continuousOracle(impulse, 24_000, 48_000);
    for (let i: number = 0; i < oracle.length; ++i) {
      assert.ok(
        Object.is(admittedMismatch.audio.samples[i], resampledDirect[i]),
        `admittedMismatch[${length}][${i}]`,
      );
      assert.ok(
        Math.abs(admittedMismatch.audio.samples[i]! - oracle[i]!) <= 2e-6,
        `oracle[${length}][${i}]`,
      );
    }

    // 3. Discarded conversion control: running the resampler at equal rate (24 kHz -> 24 kHz)
    //    executes thousands of real source tap reads and kernel reads while attenuating peak to 0.9.
    let discardedSourceTaps: number = 0;
    let discardedKernelReads: number = 0;
    const trackedDiscardedSource: Float32Array = new Proxy(impulse, {
      get(target: Float32Array, prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop))
          ++discardedSourceTaps;
        return Reflect.get(target, prop, target);
      },
    });
    const trackedDiscardedKernel: Float64Array = new Proxy(RESAMPLE_KERNEL, {
      get(target: Float64Array, prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop))
          ++discardedKernelReads;
        return Reflect.get(target, prop, target);
      },
    });
    const discardedEqual: Float32Array = resampleProductionChannels(
      [trackedDiscardedSource],
      24_000,
      24_000,
      trackedDiscardedKernel,
    )[0]!;
    assert.ok(
      discardedSourceTaps >= length * 20,
      `discardedSourceTaps=${discardedSourceTaps}`,
    );
    assert.ok(discardedKernelReads > 0);
    assert.equal(discardedEqual[impulseIndex], Math.fround(0.9));
    assert.notEqual(discardedEqual[impulseIndex], admittedEqual.audio.samples[impulseIndex]);
    tapCountsDiscarded.push(discardedSourceTaps);
  }

  // Real tap work scales linearly from N=256 to 2N=512 on both mismatched and discarded-equal runs.
  assert.ok(tapCountsMismatch[1]! > tapCountsMismatch[0]! * 1.8);
  assert.ok(tapCountsDiscarded[1]! > tapCountsDiscarded[0]! * 1.8);
});
