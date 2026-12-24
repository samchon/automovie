import type {
  IAutoMovieLoudnessIntent,
  IAutoMovieProductionSoundPlan,
  IAutoMovieRenderedProductionSound,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireProductionSoundMix } from "../test/engine/audio/requireProductionSoundMix";
import { masterProductionSound } from "./masterProductionSound";

const RATE: IAutoMovieProductionSoundPlan["sampleRate"] = 48_000;
/** The sample at which a 2 ms burst starts in a two-second tone. */
const BURST: number = RATE;

/**
 * The gain of the master at one time from the start of the burst, against the
 * gain half a second before it: the ratio of the levels of one period of the
 * 1 kHz tone, 48 samples.
 */
function gainAt(limiter: IAutoMovieLoudnessIntent.ILimiter | undefined): (seconds: number) => number {
  const bed: Float32Array = Float32Array.from({ length: 2 * RATE }, (_: unknown, i: number): number =>
    10 ** (-23 / 20) * Math.sin((2 * Math.PI * 1000 * i) / RATE));
  for (let i: number = 0; i < 96; ++i) bed[BURST + i] = 1.2 * Math.sin((2 * Math.PI * 3000 * i) / RATE + 0.3);
  const plan: IAutoMovieProductionSoundPlan = {
    version: 1,
    inputFingerprint: "master_production_sound_limiter",
    fps: 24,
    totalFrames: 48,
    sampleRate: RATE,
    channels: 2,
    events: [],
    cues: [{
      id: "bed", asset: "bed", startFrame: 0, durationFrames: 48, sourceOffsetFrame: 0,
      sourceDurationFrames: 48, gain: 1, fadeInFrames: 0, fadeOutFrames: 0, bus: "ambience", seed: 1,
    }],
    dialogue: [],
  };
  const rendered: IAutoMovieRenderedProductionSound = requireProductionSoundMix({
    plan,
    assets: new Map([["bed", bed]]),
    loudness: { integratedLufs: -23, toleranceLu: 0.5, maximumTruePeakDbtp: -1, ...(limiter && { limiter }) },
  });
  const { pcm }: IAutoMovieRenderedProductionSound = masterProductionSound({ plan, rendered }).value;
  const level = (start: number): number => {
    let energy: number = 0;
    for (let i: number = 0; i < 48; ++i) energy += pcm[2 * (start + i)]! ** 2;
    return Math.sqrt(energy);
  };
  const before: number = level(BURST - RATE / 2);
  return (seconds: number): number => level(BURST + Math.round(seconds * RATE)) / before;
}

describe("masterProductionSound with a declared limiter", (): void => {
  test("starts to turn down before a peak by the declared attack", (): void => {
    const slow: (seconds: number) => number = gainAt({ attackSeconds: 0.03 });
    const usual: (seconds: number) => number = gainAt(undefined);
    // 15 ms before the burst half of a 30 ms ramp has passed, and none of the
    // usual one, which is shorter.
    assert.ok(Math.abs(usual(-0.015) - 1) < 1e-3);
    assert.ok(slow(-0.015) < 0.95);
    assert.ok(Math.abs(slow(-0.045) - 1) < 1e-3);
  });

  test("returns after a peak with the declared time constant", (): void => {
    const lost = (release: number): number => {
      const gain: (seconds: number) => number = gainAt({ releaseSeconds: release });
      return (1 - gain(0.15)) / (1 - gain(0.05));
    };
    // What the gain still lacks falls as exp(-t / release) over 100 ms.
    for (const release of [0.1, 0.05])
      assert.ok(Math.abs(lost(release) / Math.exp(-0.1 / release) - 1) < 0.02, `${release}: ${lost(release)}`);
  });
});
