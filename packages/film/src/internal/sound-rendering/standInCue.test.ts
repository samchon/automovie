import type { IAutoMovieProductionSoundCue } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standInCue } from "./standInCue";

const RATE: number = 48_000;

function cue(bus: IAutoMovieProductionSoundCue["bus"]): IAutoMovieProductionSoundCue {
  return {
    id: "stand-in",
    asset: "missing.wav",
    startFrame: 0,
    durationFrames: 24,
    sourceOffsetFrame: 0,
    sourceDurationFrames: 24,
    gain: 1,
    fadeInFrames: 0,
    fadeOutFrames: 0,
    bus,
    seed: 7,
  };
}

describe("standInCue", (): void => {
  test("music stand-in rotation recurrence matches direct sine sum across 4096 trimmed samples within binary32 tolerance", (): void => {
    const length: number = 4096;
    const sourceStart: number = 1337;
    const samples: Float32Array = standInCue(
      cue("music"),
      {
        presentation: { start: 0, end: length },
        source: { start: sourceStart, end: sourceStart + length },
      },
      RATE,
    );
    assert.equal(samples.length, length);
    const tones: readonly (readonly [number, number])[] = [
      [110, 0.18],
      [165, 0.12],
      [220, 0.08],
    ];
    let maxDiff: number = 0;
    for (let i: number = 0; i < length; ++i) {
      const at: number = sourceStart + i;
      let expected: number = 0;
      for (const [hz, amp] of tones)
        expected += amp * Math.sin((2 * Math.PI * hz * at) / RATE);
      maxDiff = Math.max(maxDiff, Math.abs(samples[i]! - Math.fround(expected)));
    }
    assert.ok(maxDiff < 1e-6, `maxDiff=${maxDiff}`);

    // Positive control: shifting source.start changes the output phase.
    const shifted: Float32Array = standInCue(
      cue("music"),
      {
        presentation: { start: 0, end: length },
        source: { start: sourceStart + 100, end: sourceStart + 100 + length },
      },
      RATE,
    );
    assert.ok(shifted.some((v, i) => Math.abs(v - samples[i]!) > 0.05));
  });
});
