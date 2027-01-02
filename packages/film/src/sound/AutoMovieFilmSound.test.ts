import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieProductionSoundCue,
  IAutoMovieProductionSoundPlan,
  IAutoMovieResolvedRig,
  IAutoMovieSoundPropagationProfile,
} from "@automovie/interface";
import { describe, test } from "vitest";
import {
  AutoMovieFilmFrameClock,
  AutoMovieFilmLipSync,
  AutoMovieFilmProductionSoundEvidenceRasters,
  AutoMovieFilmSound,
} from "../index";
import { createInteriorAcousticTestInputs } from "../internal/test/engine/audio/createInteriorAcousticTestInputs";
import { requireProductionSoundMix } from "../internal/test/engine/audio/requireProductionSoundMix";

describe("AutoMovieFilmSound", (): void => {
  test("dialogue samples and the declared rate are read once across adjacent frame boundaries", (): void => {
    const counts = [1, 4, 128];
    const work = counts.map((count) => {
      let clock = 0;
      let values = 0;
      const input: ArrayLike<number> = { length: 2 * count - 1 };
      for (let i = 0; i < input.length; ++i)
        Object.defineProperty(input, i, { get: () => { ++values; return i % 2 ? -0.5 : 0.5; } });
      const levels = AutoMovieFilmSound.dialogueFrameLevels({
        fps: 24, get sampleRate(): number { ++clock; return 48; },
      }, { startFrame: 7, endFrame: 7 + count }, input);
      assert.equal(levels.length, count);
      for (const value of levels.slice(0, -1)) assert.equal(value, 0.5);
      assert.ok(nclose(levels[count - 1]!, Math.SQRT1_2 / 2, Number.EPSILON));
      return { count, clock, values };
    });
    assert.deepEqual(work, counts.map((count) => ({
      count, clock: 1, values: 2 * count - 1,
    })));
  });

  for (const amplitude of [1e-200, 1e200])
    test(`dialogue RMS has no intermediate square overflow or underflow at ${amplitude}`, (): void => {
      const levels = AutoMovieFilmSound.dialogueFrameLevels(
        { fps: 2, sampleRate: 4 }, { startFrame: 0, endFrame: 3 },
        [amplitude, -amplitude, 0, 0, amplitude],
      );
      assert.ok(nclose(levels[0]! / amplitude, 1, Number.EPSILON));
      assert.equal(levels[1], 0);
      assert.ok(nclose(levels[2]! / amplitude, Math.SQRT1_2, Number.EPSILON));
    });

  test("equivalent volume to surface ratios give identical impulse samples without intermediate overflow", (): void => {
    const { response } = createInteriorAcousticTestInputs();
    const base = response("same-room", 0.04, 1, null);
    assert.ok(base.success);
    const values = [1, 1e308].map((scale) => {
      const room = { volumeCubicMeters: scale, surfaceSquareMeters: scale, speedOfSoundMetersPerSecond: 400 };
      const wet = AutoMovieFilmSound.applyInteriorAcousticResponse({
        samples: Float32Array.of(1, 0), sampleRate: 8000, channels: 2,
        response: { ...base, value: { ...base.value, room } },
      });
      assert.ok(wet.success);
      // 4 V / (c S) gives 10 ms of travel and a first return at 5 ms.
      assert.equal(wet.value.findIndex((value, i) => i >= 2 && value !== 0), 80);
      return wet.value;
    });
    assert.ok(values[0]!.every((value, i) => Object.is(value, values[1]![i])));
    assert.equal(values[0]!.length, values[1]!.length);
  });

  test("speech closes at the first nearest tick even when the next whole tick lies outside the frame range", (): void => {
    const rate = { numerator: 8, denominator: 1 };
    const film = { fps: 8, sampleRate: 1 };
    const grid = new AutoMovieFilmFrameClock();
    function tick(frame: number): number {
      const result = grid.gridTick({ frame, frameRate: rate, ticksPerSecond: 1, rounding: "nearest" });
      assert.ok(result.success);
      return result.value;
    }
    for (const start of [0, 8, 9_007_199_254_740_984]) {
      const end = AutoMovieFilmSound.speechEndFrame(film, start, 1);
      // The first half-second is rounded forward at four frames.
      assert.equal(end, start + 4);
      assert.equal(tick(end - 1), tick(start));
      assert.equal(tick(end), tick(start) + 1);
    }
  });

  test("speech rejects only an unaddressable end or a non-whole sample count on an admitted clock", (): void => {
    const film = { fps: 8, sampleRate: 1 };
    assert.throws(() => AutoMovieFilmSound.speechEndFrame(film, 9_007_199_254_740_988, 1), /safe|representable/u);
    for (const count of [0, -1, 0.5, 1.25, Number.MAX_SAFE_INTEGER + 1])
      assert.throws(() => AutoMovieFilmSound.speechEndFrame(film, 0, count), /positive whole sample count/u);
  });

  test("speech reads one clock regardless of the number of frames between sample ticks", (): void => {
    const reads: number[] = [];
    for (const fps of [8, 16, 16_384]) {
      let count = 0;
      const end = AutoMovieFilmSound.speechEndFrame({
        fps, get sampleRate(): number { ++count; return 1; },
      }, 0, 1);
      assert.equal(end, fps / 2);
      reads.push(count);
    }
    assert.deepEqual(reads, [1, 1, 1]);
  });

  test("a signed lip-sync rate and window cannot cancel each other", (): void => {
    for (const [fps, seconds] of [[24, -0.5], [-24, 0.5], [-24, -0.5]] as const) {
      assert.throws(() => AutoMovieFilmSound.lipSyncWindowFrames(fps, seconds), RangeError);
      assert.throws(() => AutoMovieFilmSound.measureLipSyncLag({
        channel: [1, 0], level: [1, 0], fps, windowSeconds: seconds, minimumCorrelation: 0.3,
      }), RangeError);
    }
  });

  for (const scale of [Number.MIN_VALUE, 1e-15, 1e200]) {
    test(`lip sync ignores the channel unit at scale ${scale} and retains unread frames`, (): void => {
      const pulse = [0, 0, 0, 1, 1, 0, 0, 0, 0, 0];
      const read = (unit: number) => AutoMovieFilmSound.measureLipSyncLag({
        channel: pulse.map((value, i) => i === 0 ? null : value * unit),
        level: [0, 0, 0, 0, 0, 1, 1, 0, 0, 0],
        fps: 8, windowSeconds: 0.25, minimumCorrelation: 0.3,
      });
      const reference = read(1);
      assert.equal(reference.lagFrames, 2);
      assert.equal(reference.unread, 1);
      assert.equal(reference.verdict, "fail");
      assert.deepEqual(read(scale), reference);
    });
  }

  for (const channels of [-2, 0.5, 1.5]) {
    test(`PCM layouts reject a divisor of ${channels} channels even for complete quotients`, (): void => {
      const samples = Float32Array.of(1, 0, 0, 0, 0, 0);
      const { response } = createInteriorAcousticTestInputs();
      const invalid = [
        () => AutoMovieFilmSound.assertRasterInput(samples, 2, 2, "waveform", channels),
        () => AutoMovieFilmSound.soundWaveform(samples, 2, 2, channels),
        () => AutoMovieFilmSound.soundSpectrogram(samples, 2, 2, channels),
        () => AutoMovieFilmSound.applyInteriorAcousticResponse({
          channels, samples, sampleRate: 48_000, response: response("outdoor", null, null, null),
        }),
      ];
      const accepted: number[] = [];
      for (const [i, check] of invalid.entries())
        try {
          check();
          accepted.push(i);
        } catch (error) {
          assert.match(String(error), /channel/u);
        }
      assert.deepEqual(accepted, []);
    });
  }

  for (const channels of [1, 2, 6]) {
    test(`a sub-sample room decay returns bounded diffuse energy in ${channels} channels`, (): void => {
      const { response } = createInteriorAcousticTestInputs();
      const samples = new Float32Array(channels);
      const room = response("same-room", 1e-10, 2, null);
      const silent = AutoMovieFilmSound.applyInteriorAcousticResponse({
        channels, samples, sampleRate: 48_000, response: room,
      });
      samples[channels - 1] = 1;
      const wet = AutoMovieFilmSound.applyInteriorAcousticResponse({
        channels, samples, sampleRate: 48_000, response: room,
      });
      assert.ok(silent.success && wet.success);
      assert.deepEqual(wet.value.slice(0, channels), samples);
      const tail = wet.value.slice(channels);
      const energy = tail.reduce((sum, v) => sum + v * v, 0);
      assert.ok(silent.value.every((value) => value === 0), `silence corrupted, impulse energy ${energy}`);
      // Same one-decibel energy allowance as the room's sustained impulse tests.
      assert.ok(energy > 0 && Math.abs(10 * AutoMovieGeometryMath.log(energy * 2) / Math.LN10) < 1, String(energy));
      for (let i = 0; i < channels; ++i)
        assert.ok(tail.some((v, j) => j % channels === i && Math.abs(v) > 0));
    });
  }

  test("unequal room bands keep the diffuse response finite when the low delay gain vanishes", (): void => {
    const { response } = createInteriorAcousticTestInputs();
    const base = response("same-room", 0.3, 1, null);
    assert.ok(base.success);
    const samples = Float32Array.of(1, 0);
    const energies = [[1e-10, 0.3], [0.3, 1e-10], [0.3, 0.3]].map(([low, high]) => {
      const bands = [
        { hz: 250, reverberationTimeSeconds: low! },
        { hz: 8_000, reverberationTimeSeconds: high! },
      ];
      const wet = AutoMovieFilmSound.applyInteriorAcousticResponse({
        channels: 2, samples, sampleRate: 48_000,
        response: { ...base, value: { ...base.value, bands } },
      });
      assert.ok(wet.success);
      assert.deepEqual(wet.value.slice(0, 2), samples);
      return wet.value.slice(2).reduce((sum, v) => sum + v * v, 0);
    });
    assert.ok(energies.every((energy) => energy > 0 && energy < Infinity), String(energies));
  });

  test("the first two reflections have the declared decay across the network order change", (): void => {
    const { response } = createInteriorAcousticTestInputs();
    const base = response("same-room", 0.015, 1, null);
    assert.ok(base.success);
    // A 10 ms free path gives a first arrival after 5 ms (240 samples).
    // At 10 ms only that path has returned twice. Its extra 20 dB of
    // decay is followed by one orthonormal scattering over 16 or 32 lines.
    const room = { volumeCubicMeters: 343, surfaceSquareMeters: 400, speedOfSoundMetersPerSecond: 343 };
    for (const [channels, lines] of [[7, 16], [8, 32]] as const) {
      const samples = new Float32Array(channels);
      samples[0] = 1;
      const wet = AutoMovieFilmSound.applyInteriorAcousticResponse({
        samples, channels, sampleRate: 48_000, response: { ...base, value: { ...base.value, room } },
      });
      assert.ok(wet.success);
      assert.equal(wet.value.findIndex((value, i) => i >= channels && value !== 0), 240 * channels);
      // Both reflected amplitudes are rounded to binary32.
      assert.ok(nclose(wet.value[480 * channels]! / wet.value[240 * channels]!, 0.1 / Math.sqrt(lines), 1e-8));
    }
  });

  for (const amplitude of [0, 1e-8]) {
    test(`a master below the absolute gate retains the mix and reports the missing level at ${amplitude}`, (): void => {
      const plan: IAutoMovieProductionSoundPlan = {
        version: 1, inputFingerprint: "unmeasurable", fps: 24, totalFrames: 24,
        sampleRate: 48_000, channels: 2, events: [], cues: [], dialogue: [],
      };
      const rendered = requireProductionSoundMix({ plan });
      const pcm = rendered.pcm.map((_, i) => (i % 4 < 2 ? amplitude : -amplitude));
      const mixed = AutoMovieFilmSound.masterProductionSound({ plan, rendered: { ...rendered, pcm } });
      assert.ok(mixed.success);
      assert.deepEqual(mixed.value.pcm, pcm);
      assert.notEqual(mixed.value.pcm, pcm);
      assert.equal(mixed.value.analysis.integratedLoudness, null);
      assert.deepEqual(mixed.value.loudness.master, { mixLufs: null, gainDb: 0, limiterGainDb: 0 });
      assert.deepEqual(mixed.warnings?.map(({ severity, kind, path, value }) => [severity, kind, path, value]), [
        ["warning", "range", "$input.rendered.loudness.intent.integratedLufs", null],
      ]);
      assert.match(mixed.warnings![0]!.reason, /gate/u);
    });
  }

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
      return requireProductionSoundMix({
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

  test("verifies public lip-sync and raster dimension constants", (): void => {
    assert.deepEqual(AutoMovieFilmLipSync, {
      leadMilliseconds: -45,
      lagMilliseconds: 125,
      windowSeconds: 0.25,
      minimumCorrelation: 0.3,
    });
    assert.deepEqual(AutoMovieFilmProductionSoundEvidenceRasters, {
      waveform: { width: 960, height: 240 },
      spectrogram: { width: 512, height: 192 },
    });
  });

  test("the public tolerance and line spans apply to different clocks and readings", (): void => {
    const limits: Readonly<AutoMovieFilmLipSync.ITolerance> = AutoMovieFilmLipSync;
    assert.equal(limits.leadMilliseconds, -45);
    assert.equal(limits.lagMilliseconds, 125);
    for (const [fps, frames] of [[24, 6], [60, 15]] as const)
      assert.equal(AutoMovieFilmSound.lipSyncWindowFrames(fps, limits.windowSeconds), frames);
    // At 200 fps the inclusive boundaries lie at exactly -9 and +25 frames.
    for (const [lag, verdict] of [[-10, "fail"], [-9, "pass"], [25, "pass"], [26, "fail"]] as const) {
      const series = (at: number): number[] =>
        Array.from({ length: 160 }, (_, i) => i === at ? 1 : 0);
      const measured = AutoMovieFilmSound.measureLipSyncLag({
        channel: series(70), level: series(70 + lag), fps: 200,
        windowSeconds: limits.windowSeconds, minimumCorrelation: limits.minimumCorrelation,
      });
      assert.equal(measured.lagMilliseconds, lag * 5);
      assert.equal(measured.verdict, verdict);
    }
    // These alternating and four-phase series are orthogonal at zero lag.
    // Over a 1-frame window their edge terms are still below the cutoff.
    const weak = AutoMovieFilmSound.measureLipSyncLag({
      channel: Array.from({ length: 64 }, (_, i) => i % 2),
      level: Array.from({ length: 64 }, (_, i) => Math.floor(i / 2) % 2),
      fps: 4, windowSeconds: limits.windowSeconds, minimumCorrelation: limits.minimumCorrelation,
    });
    assert.equal(weak.constant, null);
    assert.ok(weak.correlation < limits.minimumCorrelation);
    assert.equal(weak.verdict, "inconclusive");
    for (const [clock, line, samples, expected] of [
      [{ fps: 2, sampleRate: 4 }, { startFrame: 3, endFrame: 6 }, [1, -1, 2, -2], [1, 2, 0]],
      [{ fps: 3 / 2, frameRate: { numerator: 3, denominator: 2 }, sampleRate: 4 },
       { startFrame: 1, endFrame: 3 }, [2, 2, 3, 3, 3], [2, 3]],
    ] as const)
      {
        const levels = AutoMovieFilmSound.dialogueFrameLevels(clock, line, samples);
        assert.equal(levels.length, expected.length);
        // Whole constant samples over complete frame intervals give exact integers.
        expected.forEach((value, index) => assert.ok(nclose(levels[index]!, value, 0)));
      }
  });

  test("the public raster dimensions apply to silence and a stereo pulse by default", (): void => {
    for (const samples of [new Float32Array(0), Float32Array.of(1, -1, 0, 0)]) {
      const wave = AutoMovieFilmSound.soundWaveform(samples);
      const spectrum = AutoMovieFilmSound.soundSpectrogram(samples);
      for (const [actual, kind] of [[wave, "waveform"], [spectrum, "spectrogram"]] as const) {
        const { width, height } = AutoMovieFilmProductionSoundEvidenceRasters[kind];
        assert.equal(actual.width, width);
        assert.equal(actual.height, height);
        assert.equal(actual.rgba.length, width * height * 4);
      }
    }
  });

  test("applyInteriorAcousticResponse processes unrelated rooms and refuses invalid inputs", (): void => {
    const { response } = createInteriorAcousticTestInputs();
    const impulseMono = new Float32Array(1);
    impulseMono[0] = 1;
    const small = AutoMovieFilmSound.applyInteriorAcousticResponse({
      samples: impulseMono,
      channels: 1,
      sampleRate: 48_000,
      response: response("same-room", 0.3, 1, null),
    });
    assert.ok(small.success);
    assert.ok(small.value.length > impulseMono.length);

    const impulseStereo = new Float32Array(2);
    impulseStereo[0] = 1;
    const hall = AutoMovieFilmSound.applyInteriorAcousticResponse({
      samples: impulseStereo,
      channels: 2,
      sampleRate: 48_000,
      response: response("same-room", 1.2, 0.5, null),
    });
    assert.ok(hall.success);
    assert.ok(hall.value.length > small.value.length);

    assert.throws(
      (): unknown =>
        AutoMovieFilmSound.applyInteriorAcousticResponse({
          samples: new Float32Array(3),
          channels: 2,
          sampleRate: 48_000,
          response: response("same-room", 0.5, 1, null),
        }),
      /complete frames/u,
    );
    const refused = AutoMovieFilmSound.applyInteriorAcousticResponse({
      samples: impulseMono,
      channels: 1,
      sampleRate: 48_000,
      response: response("same-room", 0, 1, null),
    });
    assert.equal(refused.success, false);
    assert.ok(refused.errors.length > 0);
  });

  test("assertRasterInput accepts valid PCM and refuses invalid dimensions or channel counts", (): void => {
    assert.doesNotThrow((): void =>
      AutoMovieFilmSound.assertRasterInput(new Float32Array(8), 4, 4, "waveform", 2),
    );
    assert.doesNotThrow((): void =>
      AutoMovieFilmSound.assertRasterInput(new Float32Array(5), 4, 4, "spectrogram", 1),
    );
    assert.doesNotThrow((): void =>
      AutoMovieFilmSound.assertRasterInput(new Float32Array(0), 4, 4, "waveform", 2),
    );
    assert.throws((): void =>
      AutoMovieFilmSound.assertRasterInput(new Float32Array(5), 4, 4, "waveform", 2),
    );
    assert.throws((): void =>
      AutoMovieFilmSound.assertRasterInput(new Float32Array(4), 0, 4, "waveform", 2),
    );
    assert.throws((): void =>
      AutoMovieFilmSound.assertRasterInput(new Float32Array(4), 4, -2, "waveform", 2),
    );
    assert.throws((): void =>
      AutoMovieFilmSound.assertRasterInput(new Float32Array(4), 4, 4, "waveform", 0),
    );
  });

  test("dialogueActivity scales unrelated level series and ranges and refuses inverted ranges", (): void => {
    const quiet = AutoMovieFilmSound.dialogueActivity([0, 0.01, 0.05, 0.1]);
    const loud = AutoMovieFilmSound.dialogueActivity([0, 0.1, 0.5, 1.0]);
    for (let i: number = 0; i < quiet.length; ++i)
      assert.ok(nclose(quiet[i]!, loud[i]!, 1e-9));
    assert.equal(quiet[0], 0);
    assert.ok(quiet[3]! > quiet[1]!);

    const tight = AutoMovieFilmSound.dialogueActivity([0.05, 0.2, 0.8], {
      closedBelowDb: 12,
      openAboveDb: 6,
    });
    assert.ok(tight[0]! < tight[2]!);
    assert.deepEqual(AutoMovieFilmSound.dialogueActivity([0, 1e-6, 0]), [0, 0, 0]);
    assert.throws((): unknown =>
      AutoMovieFilmSound.dialogueActivity([0.2], { closedBelowDb: -5, openAboveDb: 2 }),
    );
  });

  test("deriveSoundPropagation computes unrelated distances and profiles", (): void => {
    const softened: IAutoMovieSoundPropagationProfile = {
      id: "air",
      speedOfSoundMetersPerSecond: 340,
      distanceGain: { kind: "softened-inverse-square-v1", coefficient: 0.1 },
      spectral: { kind: "broadband-high-frequency-v1", absorptionDbPerMeter: 0.02 },
      segmentBoundary: "carry-across-cut",
      assumptions: ["still air"],
    };
    const near = AutoMovieFilmSound.deriveSoundPropagation({
      distanceMeters: 0,
      emissionFrame: 5,
      segmentEndFrame: 20,
      fps: 24,
      totalFrames: 60,
      profile: softened,
    });
    assert.equal(near.distanceGain, 1);
    assert.equal(near.arrivalFrame, 5);

    const inverse: IAutoMovieSoundPropagationProfile = {
      ...softened,
      distanceGain: { kind: "inverse-distance-v1", referenceMeters: 2 },
      spectral: { kind: "octave-bands-v1", bands: [{ hz: 500, absorptionDbPerMeter: 0.01 }, { hz: 4000, absorptionDbPerMeter: 0.05 }] },
      segmentBoundary: "trim-at-segment",
    };
    const far = AutoMovieFilmSound.deriveSoundPropagation({
      distanceMeters: 16,
      emissionFrame: 18,
      segmentEndFrame: 19,
      fps: 24,
      totalFrames: 60,
      profile: inverse,
    });
    assert.ok(nclose(far.distanceGain, 2 / 16, 1e-12));
    assert.equal(far.boundary, "trimmed-at-segment");
    assert.equal(far.bandGains?.length, 2);
  });

  test("phonemesToVisemes and joinDialogueVisemes compile unrelated strings, clocks and refusals", (): void => {
    const mapped = AutoMovieFilmSound.phonemesToVisemes({
      chunks: [
        { phonemes: "pɑ", startSample: 0, endSample: 4000 },
        { phonemes: "s", startSample: 6000, endSample: 8000 },
      ],
    });
    assert.ok(mapped.success);
    assert.deepEqual(mapped.value.map((v) => v.viseme), ["PP", "aa", "SS"]);

    const badPhoneme = AutoMovieFilmSound.phonemesToVisemes({
      chunks: [{ phonemes: "a", startSample: 10, endSample: 10 }],
    });
    assert.equal(badPhoneme.success, false);

    const joined = AutoMovieFilmSound.joinDialogueVisemes({
      line: { id: "d1", text: "pa s", language: "en", speaker: "s1", startFrame: 0, endFrame: 10 },
      bindings: [{ speaker: "s1", actor: "rig-a" }],
      visemes: mapped.value,
      sourceSampleRate: 48_000,
      fps: 24,
    });
    assert.ok(joined.join.success);
    assert.equal(joined.timeline?.actor, "rig-a");
    assert.ok(joined.timeline!.ranges.some((r) => r.viseme === "sil"));

    // Unbound speaker refuses cleanly.
    const unbound = AutoMovieFilmSound.joinDialogueVisemes({
      line: { id: "d2", text: "pa", language: "en", speaker: "nobody", startFrame: 0, endFrame: 10 },
      bindings: [{ speaker: "s1", actor: "rig-a" }],
      visemes: mapped.value,
      sourceSampleRate: 48_000,
      fps: 30,
    });
    assert.equal(unbound.join.success, false);
    assert.equal(unbound.timeline, null);
  });

  test("masterProductionSound masters unrelated mixes and reports unachievable targets", (): void => {
    const plan = {
      version: 1 as const,
      inputFingerprint: "master-public",
      fps: 24,
      totalFrames: 24,
      sampleRate: 48_000 as const,
      channels: 2 as const,
      events: [],
      cues: [],
      dialogue: [],
    };
    const tone = Float32Array.from({ length: 48_000 * 2 }, (_, i) =>
      0.1 * Math.sin((2 * Math.PI * 1000 * Math.floor(i / 2)) / 48_000),
    );
    const rendered = {
      pcm: tone,
      analysis: {
        version: 2 as const,
        sampleRate: 48_000 as const,
        sampleFrames: 48_000,
        runtimeSeconds: 1,
        integratedLoudness: -20,
        truePeakDbtp: -20,
        samplePeak: 0.1,
        clippingSamples: 0,
        longestSilenceSeconds: 0,
        eventAlignment: [],
      },
      loudness: {
        intent: { integratedLufs: -16, toleranceLu: 1, maximumTruePeakDbtp: -1 },
        source: "declared" as const,
        dialogueLufs: -16,
        ceilingDbtp: -1,
        lines: [],
        master: { mixLufs: -20, gainDb: 0, limiterGainDb: 0 },
      },
    };
    const mastered = AutoMovieFilmSound.masterProductionSound({ plan, rendered });
    assert.ok(mastered.success);
    assert.ok(Math.abs(mastered.value.analysis.integratedLoudness! - -16) <= 1);

    // Impossible target (+6 LUFS under -20 dBTP ceiling) fails with finding.
    const impossible = AutoMovieFilmSound.masterProductionSound({
      plan,
      rendered: {
        ...rendered,
        loudness: {
          ...rendered.loudness,
          intent: { integratedLufs: 6, toleranceLu: 0.5, maximumTruePeakDbtp: -20 },
          ceilingDbtp: -20,
        },
      },
    });
    assert.equal(impossible.success, false);
    assert.ok(impossible.errors.length > 0);
  });

  test("lipSyncWindowFrames, measureLipSyncLag and soundOpening work over unrelated rates, series and rigs", (): void => {
    assert.equal(AutoMovieFilmSound.lipSyncWindowFrames(24, 0.25), 6);
    assert.equal(AutoMovieFilmSound.lipSyncWindowFrames(30000 / 1001, 0.25), 8);
    assert.throws((): unknown => AutoMovieFilmSound.lipSyncWindowFrames(0, 0.25), RangeError);
    assert.throws((): unknown => AutoMovieFilmSound.lipSyncWindowFrames(24, -0.1), RangeError);

    // Zero-lag correlated series passes; 6-frame lag at 24 fps (250 ms > 125 ms) fails; constant is inconclusive.
    const pulse = Array.from({ length: 30 }, (_, i) => (i >= 10 && i < 16 ? 1 : 0));
    const delayed = Array.from({ length: 30 }, (_, i) => (i >= 16 && i < 22 ? 1 : 0));
    const synced = AutoMovieFilmSound.measureLipSyncLag({
      channel: pulse,
      level: pulse,
      fps: 24,
      windowSeconds: 0.3,
      minimumCorrelation: 0.3,
    });
    assert.equal(synced.verdict, "pass");
    assert.equal(synced.lagFrames, 0);

    const late = AutoMovieFilmSound.measureLipSyncLag({
      channel: pulse,
      level: delayed,
      fps: 24,
      windowSeconds: 0.35,
      minimumCorrelation: 0.3,
    });
    assert.equal(late.verdict, "fail");
    assert.equal(late.lagFrames, 6);

    const flat = AutoMovieFilmSound.measureLipSyncLag({
      channel: new Array<number>(20).fill(0.5),
      level: pulse.slice(0, 20),
      fps: 30,
      windowSeconds: 0.25,
      minimumCorrelation: 0.3,
    });
    assert.equal(flat.verdict, "inconclusive");
    assert.equal(flat.constant, "channel");

    // Two unrelated rigs with distinct coordinate/share layouts + undeclared sound returning null.
    const rigA = {
      rig: { sounds: [{ id: "ah", values: [{ of: "jaw", axis: "flexion", value: 20 }] }], shares: [] },
      coordinates: [{ of: "jaw", axis: "flexion", rest: 0 }],
      shares: [],
    } as unknown as Pick<IAutoMovieResolvedRig, "rig" | "coordinates" | "shares">;
    const rigB = {
      rig: {
        sounds: [{ id: "beak", values: [{ of: "bill", value: 10 }] }],
        shares: [{ id: "bill" }],
      },
      coordinates: [
        { of: "upper", axis: "pitch", rest: 1 },
        { of: "lower", axis: "pitch", rest: 1 },
      ],
      shares: [{ coordinates: Int32Array.of(0, 1) }],
    } as unknown as Pick<IAutoMovieResolvedRig, "rig" | "coordinates" | "shares">;
    assert.ok(nclose(AutoMovieFilmSound.soundOpening(rigA, [10], "ah")!, 0.5, 1e-12));
    assert.equal(AutoMovieFilmSound.soundOpening(rigA, [10], "missing"), null);
    assert.ok(nclose(AutoMovieFilmSound.soundOpening(rigB, [3, 4], "beak")!, 0.5, 1e-12));
    assert.equal(AutoMovieFilmSound.soundOpening(rigB, [3, 4], "ah"), null);
  });

  test("dialogueFrameLevels, speechEndFrame, soundWaveform, soundSpectrogram and createLoudnessMeter work across unrelated inputs", (): void => {
    const clock24 = { fps: 24, sampleRate: 48_000 };
    const clockNtsc = { fps: 30000 / 1001, frameRate: { numerator: 30000, denominator: 1001 }, sampleRate: 48_000 };
    const speech = new Float32Array(4000).fill(0.5);
    const levels = AutoMovieFilmSound.dialogueFrameLevels(clock24, { startFrame: 0, endFrame: 3 }, speech);
    assert.equal(levels.length, 3);
    assert.ok(nclose(levels[0]!, 0.5, 1e-6));
    assert.equal(levels[2], 0);
    assert.equal(AutoMovieFilmSound.speechEndFrame(clock24, 10, 4000), 12);
    // At 30000/1001 fps & 48 kHz, 2 frames = 3203.2 samples -> 3203 fits in 2 frames, 3204 crosses to frame 3.
    assert.equal(AutoMovieFilmSound.speechEndFrame(clockNtsc, 0, 3203), 2);
    assert.equal(AutoMovieFilmSound.speechEndFrame(clockNtsc, 0, 3204), 3);

    const monoPcm = Float32Array.from({ length: 1024 }, (_, i) => 0.4 * Math.sin((2 * Math.PI * 1000 * i) / 48_000));
    const stereoPcm = Float32Array.from({ length: 2048 }, (_, i) => 0.4 * Math.sin((2 * Math.PI * 440 * Math.floor(i / 2)) / 48_000));
    const waveMono = AutoMovieFilmSound.soundWaveform(monoPcm, 32, 16, 1);
    const waveStereo = AutoMovieFilmSound.soundWaveform(stereoPcm, 64, 24, 2);
    assert.equal(waveMono.rgba.length, 32 * 16 * 4);
    assert.equal(waveStereo.rgba.length, 64 * 24 * 4);
    const specMono = AutoMovieFilmSound.soundSpectrogram(monoPcm, 16, 12, 1);
    const specStereo = AutoMovieFilmSound.soundSpectrogram(stereoPcm, 24, 16, 2);
    assert.equal(specMono.rgba.length, 16 * 12 * 4);
    assert.equal(specStereo.rgba.length, 24 * 16 * 4);

    // Streaming ITU-R BS.1770-5 meter over unrelated channel layouts and sample rates.
    const monoMeter = AutoMovieFilmSound.createLoudnessMeter(1, 44_100);
    const monoSine = Float32Array.from({ length: 44_100 }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 1000 * i) / 44_100));
    monoMeter.push(monoSine);
    const monoReading = monoMeter.measure();
    assert.ok(monoReading.integratedLufs !== null && monoReading.integratedLufs > -20 && monoReading.integratedLufs < 0);

    const fiveCh = new Float32Array(48_000 * 5);
    for (let f: number = 0; f < 48_000; ++f) {
      const sample = 0.25 * Math.sin((2 * Math.PI * 1000 * f) / 48_000);
      fiveCh[f * 5] = sample;
      fiveCh[f * 5 + 1] = sample;
    }
    const surroundMeter = AutoMovieFilmSound.createLoudnessMeter(
      [
        { label: "L", azimuthDegrees: 30, elevationDegrees: 0 },
        { label: "R", azimuthDegrees: -30, elevationDegrees: 0 },
        { label: "C", azimuthDegrees: 0, elevationDegrees: 0 },
        { label: "Ls", azimuthDegrees: 110, elevationDegrees: 0 },
        { label: "Rs", azimuthDegrees: -110, elevationDegrees: 0 },
      ],
      48_000,
    );
    surroundMeter.push(fiveCh);
    const surroundReading = surroundMeter.measure();
    assert.ok(surroundReading.integratedLufs !== null && surroundReading.truePeakDbtp !== null);
  });

  test("resolveScoreGraceTiming exposes Film's M2 grace timing policy with synthetic arithmetic inputs", (): void => {
    // Binary vs ternary unslashed single-step rational shares against ticks (no tempo needed).
    assert.deepEqual(
      AutoMovieFilmSound.resolveScoreGraceTiming({
        ticks: 480,
        onset: 0,
        runLength: 1,
        slashed: false,
        previousDuration: 0,
        followingDuration: 480,
        freeBefore: 0,
        hasPreviousAtOnset: false,
        secondsPerQuarter: null,
      }),
      { placement: "on", duration: 240 },
    );
    assert.deepEqual(
      AutoMovieFilmSound.resolveScoreGraceTiming({
        ticks: 480,
        onset: 0,
        runLength: 1,
        slashed: false,
        previousDuration: 0,
        followingDuration: 720,
        freeBefore: 0,
        hasPreviousAtOnset: false,
        secondsPerQuarter: null,
      }),
      { placement: "on", duration: 480 },
    );

    // Slashed step refuses cleanly (returns null) when tempo is absent instead of guessing.
    assert.equal(
      AutoMovieFilmSound.resolveScoreGraceTiming({
        ticks: 480,
        onset: 480,
        runLength: 1,
        slashed: true,
        previousDuration: 480,
        followingDuration: 480,
        freeBefore: 480,
        hasPreviousAtOnset: true,
        secondsPerQuarter: null,
      }),
      null,
    );

    // With explicit pace, places before onset bounded by prior space.
    const slashedBefore = AutoMovieFilmSound.resolveScoreGraceTiming({
      ticks: 480,
      onset: 480,
      runLength: 1,
      slashed: true,
      previousDuration: 480,
      followingDuration: 480,
      freeBefore: 480,
      hasPreviousAtOnset: true,
      secondsPerQuarter: 0.5,
    });
    assert.ok(slashedBefore !== null && slashedBefore.placement === "before");
    assert.ok(nclose(slashedBefore.duration, (0.07 / 0.5) * 480, 1e-9));

    // Overflowing scale returns null instead of Infinity.
    assert.equal(
      AutoMovieFilmSound.resolveScoreGraceTiming({
        ticks: Number.MAX_VALUE,
        onset: 0,
        runLength: 1,
        slashed: true,
        previousDuration: 0,
        followingDuration: Number.MAX_VALUE,
        freeBefore: 0,
        hasPreviousAtOnset: false,
        secondsPerQuarter: 1e-10,
      }),
      null,
    );
  });

  test("film sound findings state the authored or host failure and its optional film time", (): void => {
    const finding = AutoMovieFilmSound.filmSoundFinding(
      "lines[0].pcm",
      "missing.wav",
      "A readable recording",
      "The recording is missing.",
      "Supply the recording.",
    );
    assert.deepEqual(finding, {
      domain: "video-encoding",
      kind: "audio",
      severity: "error",
      path: "lines[0].pcm",
      value: "missing.wav",
      expected: "A readable recording",
      reason: "The recording is missing.",
      fix: "Supply the recording.",
    });
    assert.deepEqual(
      AutoMovieFilmSound.filmSoundFinding(
        "lines[0].pcm",
        "missing.wav",
        "A readable recording",
        "The recording is missing.",
        "Supply the recording.",
        1.5,
      ),
      { ...finding, location: { filmTime: 1.5 } },
    );
  });
});
