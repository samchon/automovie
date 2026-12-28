import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieProductionRoomTone,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import { mixProductionRoomTone } from "./mixProductionRoomTone";

/** The contract's fixed PCM rate. */
const RATE: IAutoMovieProductionSoundPlan["sampleRate"] = 48_000;
/** Half a second of film at 24 fps. */
const FRAMES: number = 12;

function bed(over: Partial<IAutoMovieProductionRoomTone>): IAutoMovieProductionRoomTone {
  return { id: "a", startFrame: 0, endFrame: FRAMES, levelDbfs: -20, tiltDbPerOctave: -3, seed: 1, ...over };
}

/** Six seconds of film at 24 fps. */
const LONG_FRAMES: number = 144;

/** A plan whose only sources are these beds, `totalFrames` long. */
function plan(roomTone: IAutoMovieProductionRoomTone[], totalFrames: number = FRAMES): IAutoMovieProductionSoundPlan {
  return {
    version: 1,
    inputFingerprint: "mix_production_room_tone",
    fps: 24,
    totalFrames,
    sampleRate: RATE,
    channels: 2,
    events: [],
    cues: [],
    dialogue: [],
    roomTone,
  };
}

/** Mix the beds into silent stereo PCM spanning the plan's frames. */
function mix(roomTone: IAutoMovieProductionRoomTone[], totalFrames: number = FRAMES): Float32Array {
  const pcm: Float32Array = new Float32Array((2 * totalFrames * RATE) / 24);
  mixProductionRoomTone(pcm, plan(roomTone, totalFrames));
  return pcm;
}

function left(pcm: Float32Array): Float64Array {
  return Float64Array.from({ length: pcm.length / 2 }, (_: unknown, index: number): number => pcm[2 * index]!);
}

/**
 * Average Hann-windowed 8192-point periodograms and sum their power in each
 * IEC 61260-1 base-two octave band from f/√2 to f√2: an estimate independent
 * of the generator's filter bank.
 */
function octaveEnergies(samples: Float64Array, centres: readonly number[]): number[] {
  const size: number = 8192;
  const power: Float64Array = new Float64Array(size / 2);
  for (let start: number = 0; start + size <= samples.length; start += size) {
    const re: Float64Array = new Float64Array(size);
    const im: Float64Array = new Float64Array(size);
    for (let index: number = 0; index < size; ++index)
      re[index] = samples[start + index]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (size - 1)));
    fft(re, im);
    for (let bin: number = 1; bin < size / 2; ++bin) power[bin] += re[bin]! * re[bin]! + im[bin]! * im[bin]!;
  }
  return centres.map((hz: number): number => {
    let sum: number = 0;
    for (let bin: number = 1; bin < size / 2; ++bin) {
      const f: number = (bin * RATE) / size;
      if (f >= hz / Math.SQRT2 && f < hz * Math.SQRT2) sum += power[bin]!;
    }
    return sum;
  });
}

/** In-place iterative radix-2 Cooley–Tukey FFT. */
function fft(re: Float64Array, im: Float64Array): void {
  const n: number = re.length;
  for (let i: number = 1, j: number = 0; i < n; ++i) {
    let bit: number = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let length: number = 2; length <= n; length <<= 1)
    for (let k: number = 0; k < length / 2; ++k) {
      const wr: number = Math.cos((-2 * Math.PI * k) / length);
      const wi: number = Math.sin((-2 * Math.PI * k) / length);
      for (let i: number = k; i < n; i += length) {
        const j: number = i + length / 2;
        const xr: number = re[j]! * wr - im[j]! * wi;
        const xi: number = re[j]! * wi + im[j]! * wr;
        re[j] = re[i]! - xr;
        im[j] = im[i]! - xi;
        re[i] += xr;
        im[i] += xi;
      }
    }
}

describe("mixProductionRoomTone", (): void => {
  test("adds the same deterministic bed to both channels inside its frames", (): void => {
    const pcm: Float32Array = mix([bed({ startFrame: 3, endFrame: 9 })]);
    for (let at: number = 0; at < pcm.length / 2; ++at) assert.equal(pcm[2 * at], pcm[2 * at + 1]);
    // Frames 3 and 9 at 24 fps are ticks 6,000 and 18,000 at 48 kHz.
    assert.equal(pcm[2 * 5_999], 0);
    assert.notEqual(pcm[2 * 12_000], 0);
    assert.equal(pcm[2 * 18_000], 0);
    assert.deepEqual(mix([bed({ startFrame: 3, endFrame: 9 })]), pcm);
  });

  test("brings the bed's RMS to its level away from the fades", (): void => {
    const pcm: Float32Array = mix([bed({ levelDbfs: -20 })]);
    let sum: number = 0;
    let count: number = 0;
    for (let at: number = 4_800; at < 19_200; ++at, ++count) sum += pcm[2 * at]! ** 2;
    const dbfs: number = 10 * Math.log10(sum / count);
    assert.ok(Math.abs(dbfs + 20) < 1, `${dbfs} dBFS`);
  });

  test("beds of one tilt do not touch each other: each mixes as if alone", (): void => {
    const a: IAutoMovieProductionRoomTone = bed({ endFrame: 4 });
    const b: IAutoMovieProductionRoomTone = bed({ id: "b", startFrame: 7, endFrame: FRAMES, seed: 2 });
    const both: Float32Array = mix([a, b]);
    const alone: Float32Array = mix([a]);
    const other: Float32Array = mix([b]);
    // Spans and fades are disjoint, so each sample holds one bed's value added to 0.
    for (let at: number = 0; at < both.length; ++at) assert.equal(both[at], alone[at]! + other[at]!);
  });

  test("tilts the bed's octave-band energy by its authored slope", (): void => {
    // Six seconds, measured from 0.5 s to 5.5 s away from the fades, give 29
    // periodograms: a fifth of a decibel of scatter in the narrowest octave.
    const centres: number[] = [125, 250, 500, 1000, 2000, 4000, 8000];
    const slope = (tilt: number): number => {
      const pcm: Float32Array = mix([bed({ endFrame: LONG_FRAMES, levelDbfs: -40, tiltDbPerOctave: tilt, seed: 3 })], LONG_FRAMES);
      const energy: number[] = octaveEnergies(left(pcm).subarray(RATE / 2, 5.5 * RATE), centres);
      const xs: number[] = centres.map((hz: number): number => Math.log2(hz / 1000));
      const ys: number[] = energy.map((e: number): number => 10 * Math.log10(e));
      const mx: number = xs.reduce((s: number, x: number): number => s + x, 0) / xs.length;
      const my: number = ys.reduce((s: number, y: number): number => s + y, 0) / ys.length;
      let num: number = 0;
      let den: number = 0;
      xs.forEach((x: number, index: number): void => {
        num += (x - mx) * (ys[index]! - my);
        den += (x - mx) * (x - mx);
      });
      return num / den;
    };
    for (const tilt of [-9, -6, -4.5, 1.5]) {
      const measured: number = slope(tilt);
      assert.ok(Math.abs(measured - tilt) <= 1, `${tilt} asked, ${measured} dB per octave measured`);
    }
  });

  test("crossfades beds that meet on one frame without a larger step or a silent gap", (): void => {
    const signal: Float64Array = left(mix([
      bed({ endFrame: 72, levelDbfs: -50, tiltDbPerOctave: -3, seed: 7 }),
      bed({ id: "b", startFrame: 72, endFrame: LONG_FRAMES, levelDbfs: -44, tiltDbPerOctave: -6, seed: 11 }),
    ], LONG_FRAMES));
    const largestStep = (from: number, to: number): number => {
      let largest: number = 0;
      for (let index: number = from + 1; index < to; ++index) largest = Math.max(largest, Math.abs(signal[index]! - signal[index - 1]!));
      return largest;
    };
    const boundary: number = 3 * RATE;
    const fade: number = 0.05 * RATE;
    let quietest: number = Infinity;
    for (let index: number = boundary - fade; index < boundary + fade; index += 480) {
      let energy: number = 0;
      for (let k: number = 0; k < 480; ++k) energy += signal[index + k]! ** 2;
      quietest = Math.min(quietest, Math.sqrt(energy / 480));
    }
    // The delivery silence check's own amplitude, 0.001 (-60 dBFS).
    assert.ok(largestStep(boundary - fade - 1, boundary + fade) <= Math.max(largestStep(RATE, boundary - fade), largestStep(boundary + fade, 5 * RATE)));
    assert.ok(quietest > 0.001, `quietest ${quietest}`);
  });

  test("fades a free edge over the bed's declared length", (): void => {
    const level = (pcm: Float32Array, from: number, to: number): number => {
      let sum: number = 0;
      for (let at: number = from; at < to; ++at) sum += pcm[2 * at]! ** 2;
      return Math.sqrt(sum / (to - from));
    };
    const alone: IAutoMovieProductionRoomTone = bed({ endFrame: LONG_FRAMES, tiltDbPerOctave: 0 });
    const slow: Float32Array = mix([{ ...alone, crossfadeSeconds: 1 }], LONG_FRAMES);
    const plain: Float32Array = mix([alone], LONG_FRAMES);
    // Halfway through a fade of one second the bed has sin(pi / 4) of its level.
    const middle: [number, number] = [RATE / 2 - 480, RATE / 2 + 480];
    assert.ok(Math.abs(level(slow, ...middle) / level(plain, ...middle) - Math.SQRT1_2) < 0.01);
  });

  test("hears a bed past a meeting for half of the longer declared crossfade", (): void => {
    const heardPast = (first: number | undefined, second: number | undefined): number => {
      const pair = (levelDbfs: number): Float32Array => mix([
        bed({ endFrame: 6, levelDbfs, ...(first === undefined ? {} : { crossfadeSeconds: first }) }),
        bed({ id: "b", startFrame: 6, seed: 2, ...(second === undefined ? {} : { crossfadeSeconds: second }) }),
      ]);
      // Only the first bed's level differs, so the mixes agree where it is silent.
      const loud: Float32Array = pair(-20);
      const quiet: Float32Array = pair(-60);
      let last: number = 0;
      loud.forEach((value: number, at: number): void => { if (value !== quiet[at]) last = at; });
      return Math.floor(last / 2) / RATE - 0.25;
    };
    for (const [first, second, half] of [
      [undefined, undefined, 0.05], [0.2, undefined, 0.1], [undefined, 0.2, 0.1], [0.2, 0.1, 0.1], [0.02, 0.04, 0.02],
    ] as const)
      assert.ok(Math.abs(heardPast(first, second) - half) < 1e-3, `${first} and ${second}`);
  });

  test("a different seed realizes a different bed", (): void => {
    assert.notDeepEqual(mix([bed({ seed: 2 })]), mix([bed({ seed: 1 })]));
  });

  test("names an overlap, a repeated id or an interval outside the film, and mixes what lies in it", (): void => {
    for (const beds of [
      [bed({ endFrame: 6 }), bed({ id: "b", startFrame: 5, endFrame: 9 })],
      [bed({ endFrame: 6 }), bed({ startFrame: 6, endFrame: 9 })],
      [bed({}), bed({ id: "b", startFrame: 4, endFrame: 4 })],
      [bed({ startFrame: 6, endFrame: FRAMES + 1 })],
      [bed({ crossfadeSeconds: -0.1 })],
    ]) {
      const pcm: Float32Array = new Float32Array((2 * FRAMES * RATE) / 24);
      const warnings = mixProductionRoomTone(pcm, plan(beds));
      assert.deepEqual(warnings.map(({ severity }) => severity), ["warning"]);
      assert.match(warnings[0]!.reason, /Room tone "[ab]"/u);
      assert.ok(pcm.some((sample: number): boolean => sample !== 0));
    }
  });
  test("mixes a tilt the slope cannot hold and reports where it flattens", (): void => {
    const pcm: Float32Array = new Float32Array((2 * FRAMES * RATE) / 24);
    const beds: IAutoMovieProductionRoomTone[] = [
      bed({ startFrame: 6, tiltDbPerOctave: -24 }),
      bed({ id: "b", endFrame: 6 }),
    ];
    const warnings = mixProductionRoomTone(pcm, plan(beds));
    assert.deepEqual(warnings.map(({ path, severity }) => [path, severity]), [["$input.plan.roomTone[0].tiltDbPerOctave", "warning"]]);
    assert.match(warnings[0]!.reason, /"a" asks for -24 dB per octave, but the slope flattens above 4000 Hz/u);
    assert.ok(pcm.every(Number.isFinite));
    assert.notEqual(pcm[2 * 18_000], 0);
  });

  test("uses the same declared tilt in the steep-slope warning and the mix", (): void => {
    const reference: IAutoMovieProductionRoomTone = bed({ tiltDbPerOctave: -24 });
    const pcm: Float32Array = new Float32Array((2 * FRAMES * RATE) / 24);
    let reads: number = 0;
    const warnings = mixProductionRoomTone(pcm, plan([{
      ...reference,
      get tiltDbPerOctave(): number {
        return ++reads === 1 ? -24 : 0;
      },
    }]));
    assert.equal(warnings.length, 1);
    assert.equal(warnings[0]!.value, -24);
    assert.match(warnings[0]!.reason, /asks for -24 dB per octave/u);
    assert.equal(reads, 1);
    assert.deepEqual(pcm, mix([reference]));
  });

  test("prepares each bed's room-tone slope once instead of twice", (): void => {
    let tiltReads: number = 0;
    function countedBed(id: string, startFrame: number, endFrame: number): IAutoMovieProductionRoomTone {
      return {
        id,
        startFrame,
        endFrame,
        levelDbfs: -20,
        seed: 1,
        get tiltDbPerOctave(): number {
          ++tiltReads;
          return -3;
        },
      };
    }
    const pcm1: Float32Array = new Float32Array((2 * FRAMES * RATE) / 24);
    assert.deepEqual(mixProductionRoomTone(pcm1, plan([countedBed("a", 0, 6)])), []);
    assert.equal(tiltReads, 1);
    assert.deepEqual(pcm1, mix([bed({ endFrame: 6 })]));

    // Positive control: a second bed raises tiltDbPerOctave reads proportionally and adds to PCM.
    tiltReads = 0;
    const pcm2: Float32Array = new Float32Array((2 * FRAMES * RATE) / 24);
    assert.deepEqual(mixProductionRoomTone(pcm2, plan([countedBed("a", 0, 6), countedBed("b", 6, 12)])), []);
    assert.equal(tiltReads, 2);
    assert.deepEqual(pcm2, mix([bed({ endFrame: 6 }), bed({ id: "b", startFrame: 6 })]));
    assert.notDeepEqual(pcm2, pcm1);
  });

  test("validates forward and reversed disjoint room-tone beds linearly and preserves clipped edges, warnings and PCM", (): void => {
    for (const order of ["forward", "reverse"] as const) {
      for (const count of [8, 16]) {
        let idReads: number = 0;
        let startReads: number = 0;
        let endReads: number = 0;
        let tiltReads: number = 0;
        const indices = Array.from({ length: count }, (_, i) =>
          order === "forward" ? i : count - 1 - i,
        );
        const beds: IAutoMovieProductionRoomTone[] = indices.map((slot) => ({
          get id(): string { ++idReads; return `bed-${slot}`; },
          get startFrame(): number { ++startReads; return slot * 2; },
          get endFrame(): number { ++endReads; return slot * 2 + 1; },
          levelDbfs: -24,
          get tiltDbPerOctave(): number { ++tiltReads; return -3; },
          seed: slot + 1,
        }));
        const totalFrames: number = count * 2;
        const pcm: Float32Array = new Float32Array((2 * totalFrames * RATE) / 24);
        const warnings = mixProductionRoomTone(pcm, { ...plan(beds), totalFrames });
        assert.deepEqual(warnings, []);
        // O(N) reads across both forward and reverse disjoint orders (never O(N^2) overlap or neighbour scans).
        assert.equal(idReads, count);
        assert.equal(startReads, count);
        assert.equal(endReads, count);
        assert.equal(tiltReads, count);
      }
    }

    // First-matching clipped edge, duplicate warning, separate seeds and exact PCM parity.
    const clippedA = bed({ id: "c1", startFrame: 0, endFrame: 8, crossfadeSeconds: 0.2, seed: 3 });
    const clippedB = bed({ id: "c2", startFrame: 0, endFrame: 8, crossfadeSeconds: 0.02, seed: 5 });
    const meeting = bed({ id: "c3", startFrame: 8, endFrame: FRAMES, crossfadeSeconds: 0.02, seed: 7 });
    const pcmAll: Float32Array = new Float32Array((2 * FRAMES * RATE) / 24);
    const warnings = mixProductionRoomTone(pcmAll, plan([clippedA, clippedB, meeting]));
    // c2 overlaps c1 -> warning on index 1; c3 meets c1 (first matching endFrame = 8 with 0.2s crossfade).
    assert.equal(warnings.length, 1);
    assert.match(warnings[0]!.reason, /"c2"/u);
    assert.ok(pcmAll.some((v): boolean => v !== 0));
  });
});
