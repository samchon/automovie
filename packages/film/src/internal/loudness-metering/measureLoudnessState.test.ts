import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLoudnessMeter } from "@automovie/interface";

import type { ILoudnessMeterState } from "./ILoudnessMeterState";
import { createLoudnessMeterState } from "./createLoudnessMeterState";
import { measureLoudnessState } from "./measureLoudnessState";
import { pushLoudnessSamples } from "./pushLoudnessSamples";

function sine(frames: number, hz: number, amplitude: number, phase: number): Float32Array {
  return Float32Array.from({ length: frames }, (_: unknown, n: number): number => amplitude * Math.sin((2 * Math.PI * hz * n) / 48_000 + phase));
}

function stereo(mono: Float32Array): Float32Array {
  const out: Float32Array = new Float32Array(mono.length * 2);
  mono.forEach((x: number, n: number): void => {
    out[2 * n] = out[2 * n + 1] = x;
  });
  return out;
}

function measure(channels: 1 | 2, ...chunks: ArrayLike<number>[]): IAutoMovieLoudnessMeter.IMeasurement {
  const state: ILoudnessMeterState = createLoudnessMeterState(channels, 48_000, true);
  for (const chunk of chunks) pushLoudnessSamples(state, chunk);
  return measureLoudnessState(state);
}

describe("measureLoudnessState", (): void => {
  test("reads EBU Tech 3341 signal 1 as -23.0 LUFS in any chunking", (): void => {
    const reference: Float32Array = stereo(sine(20 * 48_000, 1000, 10 ** (-23 / 20), 0));
    const whole: IAutoMovieLoudnessMeter.IMeasurement = measure(2, reference);
    assert.ok(Math.abs(whole.integratedLufs! + 23) < 0.1);
    assert.equal(whole.sampleFrames, 20 * 48_000);
    assert.deepEqual(measure(2, reference.subarray(0, 12_345), reference.subarray(12_345, 600_001), reference.subarray(600_001)), whole);
  });

  test("reads a quarter-rate sine at phase pi/4 as 0 dBTP over its -3.01 dBFS sample peak", (): void => {
    // EBU Tech 3341 true-peak tolerance: +0.2 / -0.4 dB.
    const quarter: Float32Array = sine(48_000, 12_000, 1, Math.PI / 4);
    const samplePeak: number = quarter.reduce((peak: number, x: number): number => Math.max(peak, Math.abs(x)), 0);
    assert.ok(Math.abs(20 * Math.log10(samplePeak) + 3.01) < 0.01);
    const truePeak: number = measure(1, quarter).truePeakDbtp!;
    assert.ok(truePeak <= 0.2 && truePeak >= -0.4);
  });

  test("weighs channels by one, so mono reads 10 log10 2 below dual mono", (): void => {
    // Only the integrated loudness is read, so neither meter tracks true peak.
    function loudness(channels: 1 | 2, samples: Float32Array): number {
      const state: ILoudnessMeterState = createLoudnessMeterState(channels, 48_000, false);
      pushLoudnessSamples(state, samples);
      return measureLoudnessState(state).integratedLufs!;
    }
    const mono: Float32Array = sine(10 * 48_000, 1000, 0.1, 0);
    const difference: number = loudness(2, stereo(mono)) - loudness(1, mono);
    assert.ok(Math.abs(difference - 10 * Math.log10(2)) < 1e-9);
  });

  test("measures a 200 ms programme as one block", (): void => {
    assert.ok(Math.abs(measure(2, stereo(sine(9600, 1000, 10 ** (-23 / 20), 0))).integratedLufs! + 23) < 0.1);
  });

  test("measures a prefix without consuming the pending frame or the peak history", (): void => {
    const reference: Float32Array = stereo(sine(48_000, 1000, 10 ** (-23 / 20), 0));
    const state: ILoudnessMeterState = createLoudnessMeterState(2, 48_000, true);
    pushLoudnessSamples(state, reference.subarray(0, 12_345));
    const prefix: IAutoMovieLoudnessMeter.IMeasurement = measureLoudnessState(state);
    assert.equal(prefix.sampleFrames, 6_172);
    assert.deepEqual(measureLoudnessState(state), prefix);
    pushLoudnessSamples(state, reference.subarray(12_345));
    assert.deepEqual(measureLoudnessState(state), measure(2, reference));
  });

  test("reports silence as no loudness and no peak", (): void => {
    assert.deepEqual(measure(2, new Float32Array(9600)), { integratedLufs: null, truePeakDbtp: null, sampleFrames: 4800 });
  });
});
