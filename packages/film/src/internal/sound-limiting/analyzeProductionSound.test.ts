import type {
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareSoundSampleClock } from "../sound-rendering/prepareSoundSampleClock";
import { analyzeProductionSound } from "./analyzeProductionSound";

const RATE = 48_000 as const;

describe("analyzeProductionSound", (): void => {
  test("reads each PCM sample strictly once even with overlapping events and clipping", (): void => {
    const totalFrames: number = 6;
    const channels: number = 2;
    const sampleFrames: number = (totalFrames * RATE) / 24;
    const raw: Float32Array = new Float32Array(sampleFrames * channels);
    // Add clipped and unclipped peaks near frames 1 and 4 (disjoint ±1 frame windows).
    raw[2000 * channels] = 1.25;
    raw[2000 * channels + 1] = -1.5;
    raw[8000 * channels] = 0.75;

    const events: IAutoMovieProductionSoundEvent[] = Array.from(
      { length: 20 },
      (_, i): IAutoMovieProductionSoundEvent => ({
        id: `ev-${i}`,
        shot: "s1",
        event: "hit",
        kind: "contact",
        frame: i % 2 === 0 ? 1 : 4,
        timeSeconds: (i % 2 === 0 ? 1 : 4) / 24,
        emitter: { x: 0, y: 0, z: -1 },
        listener: { x: 0, y: 0, z: 0 },
        distanceMeters: 1,
        memberCount: 1,
        spreadRadiusMeters: 0,
        densityGain: 1,
        pan: 0,
        attenuation: 1,
        seed: i + 1,
      }),
    );
    const plan: IAutoMovieProductionSoundPlan = {
      version: 1,
      inputFingerprint: "analyze-single-pass",
      fps: 24,
      totalFrames,
      sampleRate: RATE,
      channels,
      events,
      cues: [],
      dialogue: [],
    };
    const clock = prepareSoundSampleClock(plan);

    let elementReads: number = 0;
    const tracked: Float32Array = new Proxy(raw, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++elementReads;
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });

    const analysis = analyzeProductionSound(plan, tracked, clock, {
      integratedLufs: -23,
      truePeakDbtp: 0,
    });
    assert.equal(elementReads, raw.length);
    assert.equal(analysis.samplePeak, 1.5);
    assert.equal(analysis.clippingSamples, 2);
    assert.equal(analysis.eventAlignment.length, 20);
    assert.equal(analysis.eventAlignment[0]!.passed, true);
    assert.equal(analysis.eventAlignment[0]!.peakSeconds, 2000 / RATE);
    assert.equal(analysis.eventAlignment[1]!.passed, true);
    assert.equal(analysis.eventAlignment[1]!.peakSeconds, 8000 / RATE);

    // Positive control: moving a sample peak updates eventAlignment and samplePeak.
    const moved: Float32Array = raw.slice();
    moved[8000 * channels] = 0;
    moved[8100 * channels] = 2.0;
    const movedAnalysis = analyzeProductionSound(plan, moved, clock, {
      integratedLufs: -23,
      truePeakDbtp: 0,
    });
    assert.equal(movedAnalysis.samplePeak, 2.0);
    assert.equal(movedAnalysis.eventAlignment[1]!.peakSeconds, 8100 / RATE);
  });
});
