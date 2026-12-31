import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieLoudnessMeter,
  IAutoMovieProductionSoundPlan,
  IAutoMovieRenderedProductionSound,
} from "@automovie/interface";

import { createLoudnessMeter } from "../loudness-metering/createLoudnessMeter";
import * as masterProductionSoundModule from "./masterProductionSound";
import { requireProductionSoundMix } from "../test/engine/audio/requireProductionSoundMix";

/** The master of a mix that meets its target. */
function masterProductionSound(
  props: Parameters<typeof masterProductionSoundModule.masterProductionSound>[0],
): IAutoMovieRenderedProductionSound {
  const master: ReturnType<typeof masterProductionSoundModule.masterProductionSound> = masterProductionSoundModule.masterProductionSound(props);
  assert.ok(master.success);
  return master.value;
}

describe("masterProductionSound", (): void => {
  test("the master stage brings a mix to its integrated target and holds its true peak under the limiter ceiling", (): void => {
    const rate: IAutoMovieProductionSoundPlan["sampleRate"] = 48_000;
    const frames: number = 240;
    const plan: IAutoMovieProductionSoundPlan = {
      version: 1,
      inputFingerprint: "test_engine_sound_true_peak_limiter",
      fps: 24,
      totalFrames: frames,
      sampleRate: rate,
      channels: 2,
      events: [],
      cues: [
        {
          id: "bed",
          asset: "bed",
          startFrame: 0,
          durationFrames: frames,
          sourceOffsetFrame: 0,
          sourceDurationFrames: frames,
          gain: 1,
          fadeInFrames: 0,
          fadeOutFrames: 0,
          bus: "ambience",
          seed: 1,
        },
      ],
      dialogue: [],
    };
    // Keep the steady bed as stereo PCM for the no-limiting control. Only
    // the transient case needs the renderer's independent true-peak report.
    const bed: Float32Array = new Float32Array(10 * rate);
    const steady: Float32Array = new Float32Array(2 * bed.length);
    const amplitude: number = 10 ** (-23 / 20);
    for (let i: number = 0; i < bed.length; ++i) {
      const sample: number = amplitude * Math.sin((2 * Math.PI * 1000 * i) / rate);
      steady[2 * i] = steady[2 * i + 1] = bed[i] = sample;
    }
    for (let i: number = 0; i < 96; ++i)
      bed[5 * rate + i] = 10 ** (0.6 / 20) *
        Math.sin((2 * Math.PI * 3000 * i) / rate + 0.3);
    const loud: IAutoMovieRenderedProductionSound = requireProductionSoundMix({
      plan,
      assets: new Map([["bed", bed]]),
    });
    const before: Float32Array = loud.pcm.slice();
    const first: IAutoMovieRenderedProductionSound =
      masterProductionSound({
        plan,
        rendered: loud,
      });
    const second: IAutoMovieRenderedProductionSound =
      masterProductionSound({
        plan,
        rendered: loud,
      });
    assert.ok(loud.analysis.truePeakDbtp !== null &&
        nclose(loud.analysis.truePeakDbtp, 0.6, 0.15), "the mix carries a +0.6 dBTP transient");
    assert.ok(first.loudness.ceilingDbtp === -2 &&
        first.analysis.truePeakDbtp !== null &&
        first.analysis.truePeakDbtp <= -2 &&
        first.analysis.integratedLoudness !== null &&
        Math.abs(first.analysis.integratedLoudness + 23) <= 0.5 &&
        first.loudness.master !== undefined &&
        first.loudness.master.limiterGainDb < 0, "the master holds the −2.0 dBTP ceiling and the −23 LUFS target");
    const gain: number = 10 ** (first.loudness.master!.gainDb / 20);
    assert.ok([rate, 2 * rate + 7, 8 * rate + 13].every((frame: number): boolean =>
        nclose(first.pcm[frame * 2]!, before[frame * 2]! * gain, 1e-6),
      ), "far from the transient the master is the mix times the static gain");

    const plain: IAutoMovieRenderedProductionSound =
      masterProductionSound({
        plan,
        rendered: { ...loud, pcm: steady },
      });
    assert.ok(plain.loudness.master !== undefined &&
        plain.loudness.master.limiterGainDb === 0 &&
        plain.analysis.integratedLoudness !== null &&
        nclose(plain.analysis.integratedLoudness, -23, 0.02), "a bed without a transient is not limited");

    assert.ok(first.pcm.length === second.pcm.length &&
        first.pcm.every(
          (x: number, index: number): boolean => x === second.pcm[index],
        ) &&
        loud.pcm.every(
          (x: number, index: number): boolean => x === before[index],
        ), "mastering is deterministic and leaves the mix unchanged");

    // Speech at −50 LUFS under ten clicks at full scale: the clicks are held
    // long before the speech is loud enough to count.
    const quiet: Float32Array = steady.map((sample): number => sample * 10 ** (-27 / 20));
    for (let click: number = 0; click < 10; ++click)
      for (let i: number = 0; i < 48; ++i)
        quiet.fill(Math.sin((2 * Math.PI * i) / 48), 2 * (click * rate + 20_000 + i), 2 * (click * rate + 20_001 + i));
    const lifted: IAutoMovieRenderedProductionSound =
      masterProductionSound({
        plan,
        rendered: { ...loud, pcm: quiet },
      });
    assert.ok(Math.abs(lifted.analysis.integratedLoudness! + 23) <= lifted.loudness.intent.toleranceLu &&
        lifted.analysis.truePeakDbtp! <= -2 &&
        lifted.loudness.master!.limiterGainDb < -20, "quiet speech under loud clicks reaches the target below the ceiling");

    for (const [label, pcm] of [
      ["leading", Float32Array.of(0.5, 0, -0.35, 0)],
      ["trailing", Float32Array.of(0, -0.35, 0, 0.5)],
      ["silent", new Float32Array(4)],
    ] as const) {
      const meter: IAutoMovieLoudnessMeter =
        createLoudnessMeter(2, rate);
      meter.push(pcm);
      const expected: IAutoMovieLoudnessMeter.IMeasurement = meter.measure();
      const master: IAutoMovieRenderedProductionSound =
        masterProductionSound({
          plan,
          rendered: {
            ...loud,
            pcm,
            loudness: {
              ...loud.loudness,
              intent: {
                ...loud.loudness.intent,
                integratedLufs: expected.integratedLufs ?? -23,
              },
            },
          },
        });
      const { analysis } = master;
      assert.ok(label === "silent"
          ? analysis.integratedLoudness === null && analysis.truePeakDbtp === null
          : expected.integratedLufs !== null &&
              analysis.integratedLoudness !== null &&
              nclose(analysis.integratedLoudness, expected.integratedLufs, 1e-12) &&
              expected.truePeakDbtp !== null &&
              analysis.truePeakDbtp !== null &&
              analysis.truePeakDbtp > 20 * Math.log10(0.5) &&
              nclose(analysis.truePeakDbtp, expected.truePeakDbtp, 1e-12), `${label} master agrees with the independent streaming meter`);
    }
  });
});
