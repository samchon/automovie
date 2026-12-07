import assert from "node:assert/strict";
import { nclose, throwsError } from "@automovie/config";
import type { IAutoMovieProductionRoomTone, IAutoMovieProductionSoundCue, IAutoMovieProductionSoundPlan } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineSound } from "./AutoMovieEngineSound";

/**
 * Average Hann-windowed 8192-point periodograms and sum their power in each
 * base-two octave band from f/√2 to f√2.
 */
function octaveEnergies(
  samples: Float64Array,
  rate: number,
  centres: readonly number[],
): number[] {
  const size: number = 8192;
  const power: Float64Array = new Float64Array(size / 2);
  for (let start: number = 0; start + size <= samples.length; start += size) {
    const re: Float64Array = new Float64Array(size);
    const im: Float64Array = new Float64Array(size);
    for (let index: number = 0; index < size; ++index)
      re[index] =
        samples[start + index]! *
        (0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (size - 1)));
    fft(re, im);
    for (let bin: number = 1; bin < size / 2; ++bin)
      power[bin] += re[bin]! * re[bin]! + im[bin]! * im[bin]!;
  }
  return centres.map((hz: number): number => {
    let sum: number = 0;
    for (let bin: number = 1; bin < size / 2; ++bin) {
      const f: number = (bin * rate) / size;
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
  for (let length: number = 2; length <= n; length <<= 1) {
    const angle: number = (-2 * Math.PI) / length;
    for (let i: number = 0; i < n; i += length)
      for (let k: number = 0; k < length / 2; ++k) {
        const wr: number = Math.cos(angle * k);
        const wi: number = Math.sin(angle * k);
        const xr: number =
          re[i + k + length / 2]! * wr - im[i + k + length / 2]! * wi;
        const xi: number =
          re[i + k + length / 2]! * wi + im[i + k + length / 2]! * wr;
        re[i + k + length / 2] = re[i + k]! - xr;
        im[i + k + length / 2] = im[i + k]! - xi;
        re[i + k] += xr;
        im[i + k] += xi;
      }
  }
}

describe("AutoMovieEngineSound", (): void => {
  /**
   * Room-tone beds are seeded, continuous noise floors at an authored level and
   * spectral tilt.
   *
   * Scenarios:
   *
   * 1. The same plan gives identical samples twice, and a different seed gives
   *    different samples.
   * 2. A bed's measured RMS away from its fades is within 0.5 dB of its authored −50
   *    dBFS.
   * 3. The octave-band energy slope between 125 Hz and 8 kHz is within 1 dB per
   *    octave of the authored tilt, for −4.5 and +1.5 dB per octave.
   * 4. Two beds that meet on one frame crossfade with no sample step larger than the
   *    largest step inside either bed, and the mix is never silent across the
   *    boundary.
   * 5. Overlapping beds are refused by name.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Equal and changed seeds exercise replay and variation. RMS, spectral slope and crossfade measure the room tone, while overlapping beds are refused.
   * @evidence contracts/development/testing.md#behavioral-verification Mixes plans whose only sources are beds through `renderProductionSound` and measures the output: RMS, an averaged-periodogram octave spectrum and sample steps. A generator that ignores the tilt, misses the level, restarts at the boundary or cuts without a crossfade fails one of the checks.
   * @evidence contracts/development/testing.md#independent-expectations The level and tilt are the authored values; the spectrum is measured by a radix-2 FFT with a Hann window and IEC 61260-1 base-two octave band edges f/√2 to f√2, independent of the generator's filter bank; the step bound is the requirement of #4056.
   */
  test("Room-tone beds are seeded, continuous noise floors at an authored level and spectral tilt", (): void => {
    const rate: IAutoMovieProductionSoundPlan["sampleRate"] = 48_000;
    function plan(
      roomTone: IAutoMovieProductionRoomTone[],
    ): IAutoMovieProductionSoundPlan {
      return {
        version: 1,
        inputFingerprint: "test_engine_sound_room_tone",
        fps: 24,
        totalFrames: 24 * 12,
        sampleRate: rate,
        channels: 2,
        events: [],
        cues: [],
        dialogue: [],
        roomTone,
      };
    }
    function bed(
      id: string,
      startFrame: number,
      endFrame: number,
      levelDbfs: number,
      tiltDbPerOctave: number,
      seed: number,
    ): IAutoMovieProductionRoomTone {
      return {
        id,
        startFrame,
        endFrame,
        levelDbfs,
        tiltDbPerOctave,
        seed,
      };
    }
    function left(pcm: Float32Array): Float64Array {
      return Float64Array.from(
        { length: pcm.length / 2 },
        (_: unknown, index: number) => pcm[index * 2]!,
      );
    }

    // 1. Determinism.
    const joined: IAutoMovieProductionSoundPlan = plan([
      bed("a", 0, 144, -50, -3, 7),
      bed("b", 144, 288, -44, -6, 11),
    ]);
    const first: Float32Array = AutoMovieEngineSound.renderProductionSound({
      plan: joined,
    }).pcm;
    const second: Float32Array = AutoMovieEngineSound.renderProductionSound({
      plan: joined,
    }).pcm;
    const reseeded: Float32Array = AutoMovieEngineSound.renderProductionSound({
      plan: plan([bed("a", 0, 144, -50, -3, 8), bed("b", 144, 288, -44, -6, 11)]),
    }).pcm;
    assert.ok(first.every((x: number, index: number): boolean => x === second[index]) &&
        first.some((x: number, index: number): boolean => x !== reseeded[index]), "the same seed gives identical samples and another seed does not");

    // 2. Level, away from the fade-in and the crossfade.
    const a: Float64Array = left(first).subarray(rate, 5 * rate);
    const rms: number = Math.sqrt(
      a.reduce((sum: number, x: number): number => sum + x * x, 0) / a.length,
    );
    assert.ok(Math.abs(20 * Math.log10(rms) + 50) <= 0.5, "the bed's RMS is within 0.5 dB of −50 dBFS");

    // 3. Tilt.
    function slope(tilt: number): number {
      const samples: Float64Array = left(
        AutoMovieEngineSound.renderProductionSound({
          plan: plan([bed("tilt", 0, 288, -40, tilt, 3)]),
        }).pcm,
      ).subarray(rate / 2, 11.5 * rate);
      const centres: number[] = [125, 250, 500, 1000, 2000, 4000, 8000];
      const energy: number[] = octaveEnergies(samples, rate, centres);
      const xs: number[] = centres.map((hz: number): number =>
        Math.log2(hz / 1000),
      );
      const ys: number[] = energy.map((e: number): number => 10 * Math.log10(e));
      const mx: number =
        xs.reduce((s: number, x: number): number => s + x, 0) / xs.length;
      const my: number =
        ys.reduce((s: number, y: number): number => s + y, 0) / ys.length;
      let num: number = 0;
      let den: number = 0;
      xs.forEach((x: number, index: number): void => {
        num += (x - mx) * (ys[index]! - my);
        den += (x - mx) * (x - mx);
      });
      return num / den;
    }
    const dark: number = slope(-4.5);
    const bright: number = slope(1.5);
    assert.ok(Math.abs(dark + 4.5) <= 1 && Math.abs(bright - 1.5) <= 1, "octave-band energy follows the authored tilt within 1 dB per octave");

    // 4. The crossfade at frame 144 (6 s).
    const signal: Float64Array = left(first);
    function largestStep(from: number, to: number): number {
      let largest: number = 0;
      for (let index: number = from + 1; index < to; ++index)
        largest = Math.max(
          largest,
          Math.abs(signal[index]! - signal[index - 1]!),
        );
      return largest;
    }
    const boundary: number = 6 * rate;
    const fade: number = 0.05 * rate;
    let quietest: number = Infinity;
    for (
      let index: number = boundary - fade;
      index < boundary + fade;
      index += 480
    ) {
      let energy: number = 0;
      for (let k: number = 0; k < 480; ++k) energy += signal[index + k]! ** 2;
      quietest = Math.min(quietest, Math.sqrt(energy / 480));
    }
    // "Never silent" is the delivery silence check's own amplitude, 0.001 (−60
    // dBFS): a 10 ms window of a bed tilted toward its low octaves swings below
    // its mean level, so the floor is silence, not a share of the level.
    const SILENCE: number = 0.001;
    assert.ok(largestStep(boundary - fade - 1, boundary + fade) <=
        Math.max(
          largestStep(rate, boundary - fade),
          largestStep(boundary + fade, 11 * rate),
        ) && quietest > SILENCE, "the crossfade steps no further than either bed and keeps a floor");

    // 5. Overlap.
    assert.ok(throwsError(
        () =>
          AutoMovieEngineSound.renderProductionSound({
            plan: plan([
              bed("a", 0, 150, -50, -3, 7),
              bed("b", 144, 288, -44, -6, 11),
            ]),
          }),
        ['Room tone "b"', "nonoverlapping"],
      ), "overlapping beds are refused");
  });

  /**
   * Cues are placed at their start frame, trimmed by their source offset,
   * summed by gain and cut at their duration, and a fade-in ramps linearly
   * from silence.
   *
   * At 24 fps and 48 kHz a frame is 2000 samples. Both cues start at frame 2
   * (sample 4000), last 2 frames (to sample 8000) and read their source from
   * frame 1 (sample 2000). The source's samples carry a ramp, so a wrong trim
   * shows as a mismatch.
   *
   * Scenarios:
   *
   * 1. Cues of gain 1 and 0.5 leave samples 0-3999 silent, make samples 4000 + k
   *    equal one common positive mix gain times 1.5 x source[2000 + k] in both
   *    channels, and stop at sample 8000.
   * 2. A one-frame fade-in is silent at sample 4000, at half gain at sample 5000
   *    and at full gain by sample 7999.
   */
  test("places, trims, sums, cuts and fades sound cues", (): void => {
    const source: Float32Array = Float32Array.from(
      { length: 8000 },
      (_: unknown, index: number): number =>
        0.05 * Math.sin((2 * Math.PI * 440 * index) / 48_000) +
        0.01 * (index / 8000),
    );
    function cue(
      id: string,
      gain: number,
      fadeInFrames: number,
    ): IAutoMovieProductionSoundCue {
      return {
        id,
        asset: "tone",
        startFrame: 2,
        durationFrames: 2,
        sourceOffsetFrame: 1,
        sourceDurationFrames: 4,
        gain,
        fadeInFrames,
        fadeOutFrames: 0,
        bus: "effects",
        seed: 1,
      };
    }
    function mix(cues: IAutoMovieProductionSoundCue[]): Float32Array {
      return AutoMovieEngineSound.renderProductionSound({
        plan: {
          version: 1,
          inputFingerprint: "sound-cue-mix",
          fps: 24,
          totalFrames: 24,
          sampleRate: 48_000,
          channels: 2,
          events: [],
          cues,
          dialogue: [],
        },
        assets: new Map([["tone", source]]),
      }).pcm;
    }

    const summed: Float32Array = mix([cue("a", 1, 0), cue("b", 0.5, 0)]);
    const gain: number = summed[4000 * 2]! / (1.5 * source[2000]!);
    assert.ok(
      summed.slice(0, 4000 * 2).every((x: number): boolean => x === 0) &&
        gain > 0 &&
        [0, 1, 999, 3999].every(
          (k: number): boolean =>
            nclose(
              summed[(4000 + k) * 2]!,
              gain * 1.5 * source[2000 + k]!,
              1e-5,
            ) && summed[(4000 + k) * 2] === summed[(4000 + k) * 2 + 1],
        ) &&
        summed[8000 * 2] === 0,
      "cue placement, trim and sum",
    );

    const faded: Float32Array = mix([cue("a", 1, 1)]);
    const fadedGain: number = faded[6000 * 2]! / source[4000]!;
    assert.ok(
      faded[4000 * 2] === 0 &&
        nclose(faded[5000 * 2]!, fadedGain * 0.5 * source[3000]!, 1e-5) &&
        nclose(faded[7999 * 2]!, fadedGain * source[5999]!, 1e-5),
      "a one-frame fade-in starts at silence",
    );
  });
});
