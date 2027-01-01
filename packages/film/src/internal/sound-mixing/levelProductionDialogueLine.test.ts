import type { IAutoMovieWorkObserver } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureIntegratedLoudness } from "../loudness-metering/measureIntegratedLoudness";
import { prepareSoundStage } from "../spatial-sound/prepareSoundStage";
import { STEREO_STAGE } from "../spatial-sound/STEREO_STAGE";
import { levelProductionDialogueLine } from "./levelProductionDialogueLine";

function placedReference(
  samples: Float32Array,
  rate: number,
  stage: typeof STEREO_STAGE,
  gainsAt: (at: number) => ArrayLike<number>,
): { readonly lufs: number | null; readonly bytes: number } {
  const placed = new Float32Array(samples.length * stage.channels);
  for (let at: number = 0; at < samples.length; ++at) {
    const gains = gainsAt(at);
    for (let c: number = 0; c < stage.channels; ++c)
      placed[at * stage.channels + c] = samples[at]! * gains[c]!;
  }
  return {
    lufs: measureIntegratedLoudness(placed, rate, stage.speakers),
    bytes: placed.byteLength,
  };
}

function surroundStage(): ReturnType<typeof prepareSoundStage> {
  return prepareSoundStage({
    speakers: [
      { label: "FL", azimuthDegrees: 30, elevationDegrees: 0 },
      { label: "FR", azimuthDegrees: -30, elevationDegrees: 0 },
      { label: "FC", azimuthDegrees: 0, elevationDegrees: 0 },
      { label: "LFE", azimuthDegrees: 0, elevationDegrees: 0, lowFrequencyEffects: true },
      { label: "SL", azimuthDegrees: 110, elevationDegrees: 0 },
      { label: "SR", azimuthDegrees: -110, elevationDegrees: 0 },
    ],
  });
}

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

  test("meters moving dialogue in blocks exactly as complete placement and metering", (): void => {
    for (const [rate, seconds] of [
      [48_000, 0.25],
      [44_100, 0.25],
      [11_025, 0.25],
      [11_025, 0.5],
    ] as const) {
      for (const [stage, gains] of [
        [STEREO_STAGE, (at: number, total: number): number[] => {
          const share: number = at / Math.max(1, total);
          return [0.9 - 0.4 * share, 0.2 + 0.5 * share];
        }],
        [surroundStage(), (at: number, total: number): number[] => {
          const share: number = at / Math.max(1, total);
          return [0.6 - 0.2 * share, 0.2 + 0.1 * share, 0.4, 0.9, 0.3 - 0.1 * share, 0.1 + 0.2 * share];
        }],
      ] as const) {
        const samples = Float32Array.from(
          { length: Math.round(rate * seconds) },
          (_, i): number => 0.2 * Math.sin((2 * Math.PI * 440 * i) / rate),
        );
        const seen: number[] = [];
        const gainsAt = (at: number): ArrayLike<number> => {
          seen.push(at);
          return gains(at, samples.length);
        };
        const result = levelProductionDialogueLine(samples, rate, -24, stage, gainsAt);
        const calls = seen.slice();
        const reference = placedReference(samples, rate, stage, gainsAt);
        assert.deepEqual(calls, Array.from({ length: samples.length }, (_, i) => i));
        if (reference.lufs === null) {
          assert.equal(result, null);
        } else {
          assert.ok(result !== null);
          assert.ok(Object.is(result.measuredLufs, reference.lufs), `lufs ${rate}: ${result.measuredLufs} vs ${reference.lufs}`);
          assert.ok(Object.is(result.gainDb, -24 - reference.lufs), `gain ${rate}: ${result.gainDb} vs ${-24 - reference.lufs}`);
        }
      }
    }

    // Short, empty and single-sample lines still use one block or return null.
    for (const length of [0, 1, 100, 4_799]) {
      const samples = Float32Array.from({ length }, (_, i): number => (i % 2 === 0 ? 0.2 : -0.2));
      const gainsAt = (at: number): number[] => [0.5, 0.25 * (1 + (at % 3))];
      const result = levelProductionDialogueLine(samples, 48_000, -24, STEREO_STAGE, gainsAt);
      const reference = placedReference(samples, 48_000, STEREO_STAGE, gainsAt);
      if (reference.lufs === null) assert.equal(result, null);
      else {
        assert.ok(result !== null);
        assert.ok(Object.is(result.measuredLufs, reference.lufs));
        assert.ok(Object.is(result.gainDb, -24 - reference.lufs));
      }
    }

    // Constant fast path and moving path with identical constant gains agree within PCM rounding.
    const rate: number = 48_000;
    const samples = Float32Array.from(
      { length: rate / 2 },
      (_, i): number => 0.2 * Math.sin((2 * Math.PI * 1000 * i) / rate),
    );
    const surround = surroundStage();
    const fixedGains = [0.6, 0.2, 0.4, 0.9, 0.3, 0.1];
    const fast = levelProductionDialogueLine(samples, rate, -24, surround, undefined, fixedGains);
    const moving = levelProductionDialogueLine(samples, rate, -24, surround, () => fixedGains);
    assert.ok(fast !== null && moving !== null);
    assert.ok(Math.abs(fast.measuredLufs - moving.measuredLufs) < 1e-6);
    assert.ok(Math.abs(fast.gainDb - moving.gainDb) < 1e-6);
  });

  test("bounds moving placement storage per block, releases reservations and survives thrown gain reads", (): void => {
    const reserves: { readonly bytes: number; released: boolean }[] = [];
    const work: IAutoMovieWorkObserver = {
      debit: (): void => {},
      reserve: (bytes: number): (() => void) => {
        const entry = { bytes, released: false };
        reserves.push(entry);
        return (): void => {
          entry.released = true;
        };
      },
    };
    for (const length of [24_000, 48_000]) {
      reserves.length = 0;
      const samples = Float32Array.from(
        { length },
        (_, i): number => 0.1 * Math.sin((2 * Math.PI * 300 * i) / 48_000),
      );
      const gainsAt = (at: number): number[] => [0.7 - 0.2 * (at / length), 0.3];
      const result = levelProductionDialogueLine(samples, 48_000, -24, STEREO_STAGE, gainsAt, undefined, work);
      assert.ok(result !== null);
      const reference = placedReference(samples, 48_000, STEREO_STAGE, gainsAt);
      assert.ok(reference.lufs !== null);
      assert.ok(Object.is(result.measuredLufs, reference.lufs));
      assert.ok(Object.is(result.gainDb, -24 - reference.lufs));
      const fullBytes: number = reference.bytes;
      assert.equal(fullBytes, length * STEREO_STAGE.channels * Float32Array.BYTES_PER_ELEMENT);
      const blockFrames: number = Math.round(48_000 / 10);
      const blockBytes: number = blockFrames * STEREO_STAGE.channels * Float32Array.BYTES_PER_ELEMENT;
      const stateBytes: number = STEREO_STAGE.channels * 8 * Float64Array.BYTES_PER_ELEMENT;
      assert.deepEqual(
        reserves.map(({ bytes }) => bytes),
        [stateBytes, blockBytes],
      );
      assert.ok(reserves.every(({ released }) => released));
      assert.ok(blockBytes < fullBytes);
    }

    // A short line reserves only its own placed frames, and thrown gain reads release both reservations.
    reserves.length = 0;
    const short = new Float32Array(100);
    levelProductionDialogueLine(short, 48_000, -24, STEREO_STAGE, () => [0.5, 0.5], undefined, work);
    assert.deepEqual(
      reserves.map(({ bytes }) => bytes),
      [STEREO_STAGE.channels * 8 * Float64Array.BYTES_PER_ELEMENT, 100 * STEREO_STAGE.channels * Float32Array.BYTES_PER_ELEMENT],
    );
    assert.ok(reserves.every(({ released }) => released));

    reserves.length = 0;
    const throwing = new Float32Array(20_000);
    assert.throws(
      () => levelProductionDialogueLine(
        throwing,
        48_000,
        -24,
        STEREO_STAGE,
        (at: number): number[] => {
          if (at === 5_000) throw new Error("gain read failed");
          return [0.5, 0.5];
        },
        undefined,
        work,
      ),
      /gain read failed/u,
    );
    assert.equal(reserves.length, 2);
    assert.ok(reserves.every(({ released }) => released));

    // Constant path reserves meter state only.
    reserves.length = 0;
    levelProductionDialogueLine(short, 48_000, -24, STEREO_STAGE, undefined, [0.5, 0.5], work);
    assert.deepEqual(reserves.map(({ bytes }) => bytes), [8 * Float64Array.BYTES_PER_ELEMENT]);
    assert.ok(reserves.every(({ released }) => released));
  });
});
