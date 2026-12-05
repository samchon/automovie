import type {
  IAutoMovieDeriveProductionSoundPlan,
  IAutoMovieDialogueMouth,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieFilmTimeline,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import {
  throwsError,
} from "../../../../test/src/features/internal/throwsError";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineSound } from "../index";

describe("AutoMovieEngineSound", (): void => {
  test("replays cue PCM at the correct clock and source phase", (): void => {
    const plan: IAutoMovieProductionSoundPlan = {
      version: 1,
      inputFingerprint: "sha256:replay",
      fps: 1000,
      totalFrames: 120,
      sampleRate: 48_000,
      channels: 2,
      events: [],
      dialogue: [],
      cues: [
        {
          id: "music",
          asset: "public/music.json",
          bus: "music",
          seed: 7,
          sourceDurationFrames: 100,
          sourceOffsetFrame: 0,
          startFrame: 20,
          durationFrames: 80,
          gain: 0.25,
          fadeInFrames: 0,
          fadeOutFrames: 0,
        },
      ],
    };
    const original: IAutoMovieProductionSoundPlan = structuredClone(plan);
    const first: Float32Array<ArrayBufferLike> =
      AutoMovieEngineSound.renderProductionSound({
        plan,
      }).pcm;
    const second: Float32Array<ArrayBufferLike> =
      AutoMovieEngineSound.renderProductionSound({
        plan,
      }).pcm;
    assert.equal(
      Buffer.from(first.buffer).equals(Buffer.from(second.buffer)),
      true,
      "byte-identical replay",
    );
    assert.deepEqual(
      {
        fingerprint: plan.inputFingerprint,
        events: plan.events,
        dialogue: plan.dialogue,
        frameRate: plan.frameRate,
        cues: plan.cues.map(
          (
            cue: IAutoMovieProductionSoundPlan["cues"][number],
          ): { id: string; asset: string; bus: string } => ({
            id: cue.id,
            asset: cue.asset,
            bus: cue.bus,
          }),
        ),
      },
      {
        fingerprint: original.inputFingerprint,
        events: original.events,
        dialogue: original.dialogue,
        frameRate: original.frameRate,
        cues: original.cues.map(
          (
            cue: IAutoMovieProductionSoundPlan["cues"][number],
          ): { id: string; asset: string; bus: string } => ({
            id: cue.id,
            asset: cue.asset,
            bus: cue.bus,
          }),
        ),
      },
      "input metadata is immutable",
    );
    assert.equal(
      plan.version === original.version &&
        plan.channels === original.channels &&
        nclose(plan.fps, original.fps, 0) &&
        plan.totalFrames === original.totalFrames &&
        plan.sampleRate === original.sampleRate &&
        plan.cues.length === original.cues.length &&
        plan.cues.every(
          (
            cue: IAutoMovieProductionSoundPlan["cues"][number],
            index: number,
          ): boolean => {
            const expected:
              | IAutoMovieProductionSoundPlan["cues"][number]
              | undefined = original.cues[index];
            return (
              expected !== undefined &&
              cue.seed === expected.seed &&
              cue.sourceDurationFrames === expected.sourceDurationFrames &&
              cue.sourceOffsetFrame === expected.sourceOffsetFrame &&
              cue.startFrame === expected.startFrame &&
              cue.durationFrames === expected.durationFrames &&
              nclose(cue.gain, expected.gain, 0) &&
              cue.fadeInFrames === expected.fadeInFrames &&
              cue.fadeOutFrames === expected.fadeOutFrames
            );
          },
        ),
      true,
      "input numeric operands are immutable",
    );
    const shifted: Float32Array<ArrayBufferLike> =
      AutoMovieEngineSound.renderProductionSound({
        plan: { ...plan, cues: [{ ...plan.cues[0], sourceOffsetFrame: 20 }] },
      }).pcm;
    assert.equal(
      !Buffer.from(first.buffer).equals(Buffer.from(shifted.buffer)),
      true,
      "source clock changes the waveform",
    );
    assert.deepEqual(first.length, 5760 * 2, "120ms interleaved stereo");
    assert.deepEqual(
      shifted.length,
      first.length,
      "source shift keeps film duration",
    );
    for (const pcm of [first, shifted]) {
      assert.equal(
        pcm.subarray(0, 960 * 2).every((v: number): boolean => nclose(v, 0, 0)),
        true,
        "20ms leading silence",
      );
      assert.equal(
        pcm
          .subarray(960 * 2, 4800 * 2)
          .some((v: number): boolean => !nclose(v, 0, 0)),
        true,
        "the cue is audible",
      );
    }
  });

  test("ducks the score during adopted dialogue placement", (): void => {
    const audioCue: IAutoMovieFilmTimeline["tracks"]["audio"][number] = {
      id: "bed",
      asset: "music.wav",
      sourceDurationFrames: 12,
      sourceOffsetFrame: 0,
      startFrame: 0,
      durationFrames: 12,
      gain: 1,
      fadeInFrames: 0,
      fadeOutFrames: 0,
      bus: "music",
    };
    const inputs: IAutoMovieDeriveProductionSoundPlan.IProps = {
      timeline: {
        version: 1,
        builder: "sound-test",
        inputFingerprint: "test",
        sourceDigest: "test",
        id: "test",
        fps: 24,
        totalFrames: 12,
        segments: [],
        omissions: [],
        tracks: {
          audio: [
            audioCue,
            { ...audioCue, id: "room", asset: "room.wav", bus: "ambience" },
          ],
          captions: [
            { id: "a", text: "a", language: "en", startFrame: 2, endFrame: 4 },
            { id: "b", text: "b", language: "en", startFrame: 3, endFrame: 5 },
            { id: "c", text: "c", language: "en", startFrame: 9, endFrame: 10 },
          ],
          effects: [],
        },
      },
      contracts: new Map(),
      compiled: new Map(),
    };
    const policy: NonNullable<IAutoMovieProductionSoundPlan["scoreDucking"]> = {
      gain: 0.25,
      attackFrames: 1,
      releaseFrames: 2,
    };
    const dry: IAutoMovieProductionSoundPlan =
      AutoMovieEngineSound.deriveProductionSoundPlan(inputs);
    const ducked: IAutoMovieProductionSoundPlan =
      AutoMovieEngineSound.deriveProductionSoundPlan({
        ...inputs,
        scoreDucking: policy,
      });
    const assets: ReadonlyMap<string, Float32Array> = new Map([
      ["music.wav", new Float32Array(24_000).fill(0.25)],
      ["room.wav", new Float32Array(24_000).fill(0.125)],
    ]);
    // Each adopted line is a 1000-sample 1 kHz tone at 0.07 peak, near the
    // −23 LUFS dialogue target, so levelling accepts it. The beds are read with
    // the speech removed: the same plan and lines mixed over silent beds are
    // subtracted, leaving the music and ambience the ducking shapes.
    const tone: Float32Array = Float32Array.from(
      { length: 1_000 },
      (_: unknown, index: number): number =>
        0.07 * Math.sin((2 * Math.PI * 1_000 * index) / 48_000),
    );
    const dialogue: ReadonlyMap<string, Float32Array> = new Map([
      ["a", tone],
      ["b", tone],
    ]);
    const silentBeds: ReadonlyMap<string, Float32Array> = new Map(
      [...assets].map(
        ([asset, samples]: [string, Float32Array]): [string, Float32Array] => [
          asset,
          new Float32Array(samples.length),
        ],
      ),
    );
    function mix(
      plan: IAutoMovieProductionSoundPlan,
      lines: ReadonlyMap<string, Float32Array> = dialogue,
    ): Float32Array {
      const full: Float32Array = AutoMovieEngineSound.renderProductionSound({
        plan,
        assets,
        dialogue: lines,
      }).pcm;
      const speech: Float32Array = AutoMovieEngineSound.renderProductionSound({
        plan,
        assets: silentBeds,
        dialogue: lines,
      }).pcm;
      return full.map(
        (value: number, index: number): number => value - speech[index]!,
      );
    }
    const actual: Float32Array = mix(ducked);
    const dryPcm: Float32Array = mix(dry);
    const expected: ReadonlyArray<readonly [number, number]> = [
      [2_000, 0.375],
      [3_000, 0.28125],
      [4_000, 0.1875],
      [7_000, 0.1875],
      [10_000, 0.1875],
      [12_000, 0.28125],
      [14_000, 0.375],
      [18_000, 0.375],
    ];
    assert.equal(
      (() =>
        ducked.scoreDucking !== policy &&
        expected.every(
          ([sample, value]: readonly [number, number]): boolean =>
            nclose(actual[sample * 2]!, value, 1e-6) &&
            nclose(actual[sample * 2 + 1]!, value, 1e-6) &&
            nclose(dryPcm[sample * 2]!, 0.375, 1e-6),
        ))(),
      true,
      "adopted dialogue attenuates music only, including the strongest overlapping ramp",
    );

    const ntsc: IAutoMovieProductionSoundPlan =
      AutoMovieEngineSound.deriveProductionSoundPlan({
        ...inputs,
        timeline: {
          ...inputs.timeline,
          fps: 30_000 / 1_001,
          frameRate: { numerator: 30_000, denominator: 1_001 },
        },
        scoreDucking: policy,
      });
    const singleLine: ReadonlyMap<string, Float32Array> = new Map([["a", tone]]);
    // At 48 kHz the exact frame period is 1,601.6 samples. Rounding the
    // absolute anchors gives 1,602 to 3,203 and 6,406 to 9,610.
    const ntscPcm: Float32Array = mix(ntsc, singleLine);
    assert.equal(
      ((): boolean =>
        nclose(ntscPcm[1_602 * 2]!, 0.375, 1e-6) &&
        nclose(ntscPcm[1_603 * 2]!, 0.375 - 0.1875 / 1_601, 1e-6) &&
        nclose(ntscPcm[9_609 * 2]!, 0.375 - 0.1875 / 3_204, 1e-6) &&
        nclose(ntscPcm[9_610 * 2]!, 0.375, 1e-6))(),
      true,
      "NTSC ramps start and end at the rounded absolute frame boundaries",
    );

    const edgePlan: IAutoMovieProductionSoundPlan = {
      ...ducked,
      scoreDucking: { ...policy, attackFrames: 2 },
      dialogue: [
        { ...ducked.dialogue[0]!, startFrame: 1, endFrame: 2 },
        { ...ducked.dialogue[1]!, startFrame: 10, endFrame: 11 },
      ],
    };
    const clipped: Float32Array = mix(edgePlan);
    const longRamp: Float32Array = mix(
      {
        ...edgePlan,
        scoreDucking: {
          gain: 0.25,
          attackFrames: Number.MAX_SAFE_INTEGER,
          releaseFrames: Number.MAX_SAFE_INTEGER,
        },
      },
      singleLine,
    );
    assert.equal(
      ((): boolean =>
        nclose(clipped[0]!, 0.28125, 1e-6) &&
        nclose(clipped[23_000 * 2]!, 0.234375, 1e-6) &&
        nclose(longRamp[0]!, 0.1875, 1e-6) &&
        nclose(longRamp[23_999 * 2]!, 0.1875, 1e-6))(),
      true,
      "film clipping keeps ramp phase and even long virtual anchors stay admissible",
    );

    const invalid: Array<
      NonNullable<IAutoMovieProductionSoundPlan["scoreDucking"]>
    > = [
      { ...policy, gain: 1.25 },
      { ...policy, releaseFrames: -1 },
    ];
    assert.equal(
      (() =>
        invalid.every(
          (
            scoreDucking: NonNullable<
              IAutoMovieProductionSoundPlan["scoreDucking"]
            >,
          ): boolean =>
            throwsError(
              (): IAutoMovieProductionSoundPlan =>
                AutoMovieEngineSound.deriveProductionSoundPlan({
                  ...inputs,
                  scoreDucking,
                }),
              ["score ducking"],
            ) &&
            throwsError(
              (): Float32Array => mix({ ...dry, scoreDucking }),
              ["score ducking"],
            ),
        ))(),
      true,
      "malformed score policy is refused before mixing",
    );
  });

  test("AutoMovieEngineSound.dialogueEnvelopeJaw opens the jaw with the frame level", (): void => {
    assert.deepEqual(AutoMovieEngineSound.dialogueEnvelopeJaw(0), 0, "silence");
    assert.deepEqual(AutoMovieEngineSound.dialogueEnvelopeJaw(1e-9), 0, "floor");
    const full: number = AutoMovieEngineSound.dialogueEnvelopeJaw(1);
    assert.equal(full > 0, true, "open");
    assert.deepEqual(AutoMovieEngineSound.dialogueEnvelopeJaw(10), full, "cap");
    const openings: number[] = [0.001, 0.01, 0.1, 1].map(
      AutoMovieEngineSound.dialogueEnvelopeJaw,
    );
    assert.equal(
      openings.every(
        (value: number, index: number): boolean =>
          index === 0 || value >= openings[index - 1]!,
      ),
      true,
      "monotone",
    );
    assert.equal(
      Math.abs(AutoMovieEngineSound.dialogueEnvelopeJaw(0.1) - 12) <= 1e-6,
      true,
      "full opening at -20 dBFS",
    );
    assert.deepEqual(
      AutoMovieEngineSound.dialogueEnvelopeJaw(0.5),
      12,
      "louder is no wider",
    );
    const middle: number = AutoMovieEngineSound.dialogueEnvelopeJaw(
      10 ** (-35 / 20),
    );
    assert.equal(middle > 0 && middle < 12, true, "between floor and full");
  });

  test("measures RMS dialogue level on the film clock", (): void => {
    const samples: Float32Array = Float32Array.from(
      { length: 4000 },
      (_: unknown, index: number): number =>
        index < 2000
          ? 0
          : 0.1 * Math.SQRT2 * Math.sin((2 * Math.PI * 1200 * index) / 48_000),
    );
    const levels: Float64Array = AutoMovieEngineSound.dialogueFrameLevels(
      { fps: 24, sampleRate: 48_000 },
      { startFrame: 10, endFrame: 12 },
      samples,
    );
    assert.deepEqual(levels.length, 2, "two frames");
    assert.deepEqual(levels[0], 0, "silent frame");
    assert.equal(Math.abs(levels[1]! - 0.1) <= 1e-6, true, "sine frame");
  });

  test("shares chunk samples equally across timed phonemes", (): void => {
    const timed = AutoMovieEngineSound.phonemesToVisemes({
      chunks: [{ phonemes: "pa", startSample: 0, endSample: 100 }],
    });
    assert.deepEqual(
      timed.map((row) => [row.phoneme, row.startSample, row.endSample]),
      [
        ["p", 0, 50],
        ["a", 50, 100],
      ],
      "shares",
    );
    assert.equal(
      throwsError(() =>
        AutoMovieEngineSound.phonemesToVisemes({
          chunks: [{ phonemes: "pa", startSample: 5, endSample: 5 }],
        }),
      ),
      true,
      "empty interval",
    );
  });

  test("rounds the last speech sample up to a frame boundary", (): void => {
    const clock: Parameters<typeof AutoMovieEngineSound.speechEndFrame>[0] = {
      fps: 30,
      sampleRate: 48000,
    };
    assert.deepEqual(
      AutoMovieEngineSound.speechEndFrame(clock, 0, 48000),
      30,
      "one second",
    );
    assert.deepEqual(
      AutoMovieEngineSound.speechEndFrame(clock, 0, 1),
      1,
      "one sample",
    );
    assert.deepEqual(
      AutoMovieEngineSound.speechEndFrame(clock, 30, 24000),
      45,
      "half second later",
    );
    assert.equal(
      throwsError(() => AutoMovieEngineSound.speechEndFrame(clock, 0, 0)),
      true,
      "empty",
    );
  });

  test("one actor's dialogue mouth is read from the film's mouth track at any second", (): void => {
    const track: IAutoMovieDialogueMouthTrack = {
      fps: 24,
      lines: [
        {
          line: "ann-1",
          actor: "ann",
          startFrame: 10,
          endFrame: 16,
          jaw: [0, 6, 12, 3, 3, 3],
          ranges: [
            { startFrame: 10, endFrame: 12, viseme: "PP" },
            { startFrame: 12, endFrame: 16, viseme: "aa" },
          ],
        },
        {
          line: "bob-1",
          actor: "bob",
          startFrame: 10,
          endFrame: 13,
          jaw: [0, 6, 12],
          ranges: null,
        },
        {
          line: "ann-2",
          actor: "ann",
          startFrame: 15,
          endFrame: 18,
          jaw: [9, 9, 9],
          ranges: null,
        },
      ],
    };
    function at(actor: string, frame: number): IAutoMovieDialogueMouth {
      return AutoMovieEngineSound.sampleDialogueMouth({
        track,
        actor,
        seconds: frame / 24,
      });
    }
    function heaviest(weights: IAutoMovieHumanVisemeWeights): string {
      return Object.entries(weights).reduce(
        (best: [string, number], entry: [string, number | undefined]) =>
          (entry[1] ?? 0) > best[1] ? [entry[0], entry[1] ?? 0] : best,
        ["", -1],
      )[0];
    }
    function silent(mouth: IAutoMovieDialogueMouth): boolean {
      return (
        mouth.jaw === 0 &&
        JSON.stringify(mouth.visemes) === JSON.stringify({ sil: 1 })
      );
    }

    assert.equal(
      silent(at("ann", 9)) && silent(at("carol", 11)),
      true,
      "outside every line the mouth is closed and sets no channel",
    );
    assert.equal(
      at("ann", 11).jaw === 6 &&
        at("ann", 11.5).jaw === 6 &&
        at("ann", 12).jaw === 12,
      true,
      "the jaw is the opening of the frame holding the second",
    );
    assert.deepEqual(
      [heaviest(at("ann", 11).visemes), heaviest(at("ann", 14).visemes)],
      ["PP", "aa"],
      "a phoneme-driven line closes the lips on its bilabial and opens on its vowel",
    );
    const half: IAutoMovieDialogueMouth = at("bob", 11);
    assert.equal(
      nclose(half.visemes.aa ?? -1, 0.5) &&
        nclose(half.visemes.sil ?? -1, 0.5) &&
        silent(at("bob", 10)) &&
        nclose(at("bob", 12).visemes.aa ?? -1, 1),
      true,
      "an envelope line opens aa by the jaw's share of the maximum speech opening",
    );
    const handed: IAutoMovieDialogueMouth = at("ann", 15);
    assert.equal(
      at("ann", 14).jaw === 3 &&
        handed.jaw === 9 &&
        nclose(handed.visemes.aa ?? -1, 0.75) &&
        nclose(handed.visemes.sil ?? -1, 0.25),
      true,
      "the later-starting line of one actor speaks from its start",
    );
    assert.equal(
      JSON.stringify(at("ann", 12.25)) === JSON.stringify(at("ann", 12.25)),
      true,
      "sampling is repeatable",
    );
  });
});
