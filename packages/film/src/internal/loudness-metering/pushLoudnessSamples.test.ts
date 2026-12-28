import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { advanceTruePeakRing } from "./advanceTruePeakRing";
import { createLoudnessMeterState } from "./createLoudnessMeterState";
import { pushLoudnessSamples } from "./pushLoudnessSamples";

function noise(length: number): Float64Array {
  let seed: number = 7;
  return Float64Array.from({ length }, (): number => {
    seed = Math.imul(seed, 1664525) + 1013904223;
    return ((seed >>> 0) / 2 ** 32 - 0.5) * 0.4;
  });
}

describe("pushLoudnessSamples", (): void => {
  test("counts whole interleaved frames and closes a 100 ms sub-block every 4800 frames", (): void => {
    const state: ILoudnessMeterState = createLoudnessMeterState(2, 48_000, false);
    pushLoudnessSamples(state, new Float64Array(2 * 4800 * 2 + 3));
    assert.equal(state.frames, 9601);
    assert.equal(state.channel, 1);
    assert.equal(state.subBlocks.length, 2);
    assert.equal(state.subBlockFrames, 1);
  });

  test("leaves the same state however the stream is split", (): void => {
    const samples: Float64Array = noise(2 * 5000 + 1);
    const whole: ILoudnessMeterState = createLoudnessMeterState(2, 48_000, true);
    pushLoudnessSamples(whole, samples);
    const parts: ILoudnessMeterState = createLoudnessMeterState(2, 48_000, true);
    for (const [from, to] of [[0, 1], [1, 4801], [4801, 7777], [7777, samples.length]] as const)
      pushLoudnessSamples(parts, samples.subarray(from, to));
    assert.deepEqual(parts, whole);
  });

  test("keeps the block ends on the clock when ten does not divide the rate", (): void => {
    const state: ILoudnessMeterState = createLoudnessMeterState(1, 11_025, false);
    pushLoudnessSamples(state, new Float64Array(11_025).fill(0.5));
    assert.equal(state.subBlocks.length, 10);
    assert.equal(state.subBlockFrames, 0);
  });

  test("finds the peak that reading every interpolant finds", (): void => {
    const samples: Float64Array = noise(2 * 5000).map((x, i): number => x * (1 + Math.sin(i / 900)));
    const state: ILoudnessMeterState = createLoudnessMeterState(2, 48_000, true);
    pushLoudnessSamples(state, samples);
    const ring: Float64Array = new Float64Array(state.history!.length);
    const at: Int32Array = new Int32Array(2);
    let peak: number = 0;
    samples.forEach((x, i): void => { peak = Math.max(peak, Math.abs(x), advanceTruePeakRing(ring, at, i % 2, x)); });
    assert.equal(state.peak, peak);
    assert.deepEqual(state.history, ring);
  });

  test("holds the sample peak when it exceeds every interpolant", (): void => {
    const state: ILoudnessMeterState = createLoudnessMeterState(1, 48_000, true);
    pushLoudnessSamples(state, [0, 0.5, 0]);
    assert.ok(state.peak >= 0.5);
  });

  test("skips K-filtering on zero-weight LFE channels and advances nextSubBlockFrame on boundaries", (): void => {
    const speakers = [
      { label: "FL", azimuthDegrees: 30, elevationDegrees: 0 },
      { label: "FR", azimuthDegrees: -30, elevationDegrees: 0 },
      { label: "FC", azimuthDegrees: 0, elevationDegrees: 0 },
      { label: "LFE", azimuthDegrees: 0, elevationDegrees: 0, lowFrequencyEffects: true },
      { label: "SL", azimuthDegrees: 110, elevationDegrees: 0 },
      { label: "SR", azimuthDegrees: -110, elevationDegrees: 0 },
    ] as const;
    const frames: number = 4800;
    const lfeOnly = new Float64Array(frames * 6);
    for (let f: number = 0; f < frames; ++f) lfeOnly[f * 6 + 3] = 0.8 * Math.sin(0.1 * f);
    const lfeState: ILoudnessMeterState = createLoudnessMeterState(speakers, 48_000, false);
    assert.equal(lfeState.nextSubBlockFrame, 4800);
    pushLoudnessSamples(lfeState, lfeOnly);
    assert.equal(lfeState.totalEnergy, 0);
    assert.equal(lfeState.subBlocks.length, 1);
    assert.equal(lfeState.nextSubBlockFrame, 9600);
    // LFE channel (index 3) filter memory stays untouched when K-filtering is skipped.
    assert.ok(lfeState.filter.subarray(3 * 8, 4 * 8).every((v): boolean => v === 0));

    // Positive control: the same signal on weighted channel 0 populates filter memory and energy.
    const flOnly = new Float64Array(frames * 6);
    for (let f: number = 0; f < frames; ++f) flOnly[f * 6] = 0.8 * Math.sin(0.1 * f);
    const flState: ILoudnessMeterState = createLoudnessMeterState(speakers, 48_000, false);
    pushLoudnessSamples(flState, flOnly);
    assert.ok(flState.totalEnergy > 0);
    assert.ok(flState.filter.subarray(0, 8).some((v): boolean => v !== 0));
  });
});
