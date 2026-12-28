import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureIntegratedLoudness } from "../loudness-metering/measureIntegratedLoudness";
import { prepareSoundStage } from "../spatial-sound/prepareSoundStage";
import { STEREO_STAGE } from "../spatial-sound/STEREO_STAGE";
import { levelProductionDialogueLine } from "./levelProductionDialogueLine";

describe("levelProductionDialogueLine", (): void => {
  test("measures constant-gain placement by mono K-filtering and energy scaling", (): void => {
    const rate: number = 48_000;
    const samples = Float32Array.from(
      { length: rate / 2 },
      (_, i): number => 0.2 * Math.sin((2 * Math.PI * 1000 * i) / rate),
    );
    const surround = prepareSoundStage({
      speakers: [
        { label: "FL", azimuthDegrees: 30, elevationDegrees: 0 },
        { label: "FR", azimuthDegrees: -30, elevationDegrees: 0 },
        { label: "FC", azimuthDegrees: 0, elevationDegrees: 0 },
        { label: "LFE", azimuthDegrees: 0, elevationDegrees: 0, lowFrequencyEffects: true },
        { label: "SL", azimuthDegrees: 110, elevationDegrees: 0 },
        { label: "SR", azimuthDegrees: -110, elevationDegrees: 0 },
      ],
    });
    const fixedGains = [0.6, 0.2, 0.4, 0.9, 0.3, 0.1];
    let gainCalls: number = 0;
    const fast = levelProductionDialogueLine(
      samples,
      rate,
      -24,
      surround,
      (): ArrayLike<number> => {
        ++gainCalls;
        return fixedGains;
      },
      fixedGains,
    );
    assert.ok(fast !== null);
    assert.equal(gainCalls, 0);

    // Compare against explicit multi-channel placement and BS.1770-5 metering.
    const placed = new Float32Array(samples.length * surround.channels);
    for (let i: number = 0; i < samples.length; ++i)
      for (let c: number = 0; c < surround.channels; ++c)
        placed[i * surround.channels + c] = samples[i]! * fixedGains[c]!;
    const directLufs: number | null = measureIntegratedLoudness(
      placed,
      rate,
      surround.speakers,
    );
    assert.ok(directLufs !== null);
    assert.ok(Math.abs(fast.measuredLufs - directLufs) < 1e-6);
    assert.ok(Math.abs(fast.gainDb - (-24 - directLufs)) < 1e-6);

    // Positive control: time-varying gains invoke gainsAt per sample and produce a different level.
    let movingCalls: number = 0;
    const moving = levelProductionDialogueLine(
      samples,
      rate,
      -24,
      STEREO_STAGE,
      (at: number): ArrayLike<number> => {
        ++movingCalls;
        const share: number = at / samples.length;
        return [1 - 0.5 * share, 0.5 * share];
      },
    );
    assert.ok(moving !== null);
    assert.equal(movingCalls, samples.length);
    const defaultStereo = levelProductionDialogueLine(samples, rate, -24, STEREO_STAGE);
    assert.ok(defaultStereo !== null);
    assert.notEqual(moving.measuredLufs, defaultStereo.measuredLufs);
  });
});
