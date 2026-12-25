import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type { IAutoMovieProductionSoundCue } from "@automovie/interface";
import { describe, test } from "vitest";
import { requireProductionSoundMix } from "../internal/test/engine/audio/requireProductionSoundMix";

describe("AutoMovieFilmSound", (): void => {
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
});
