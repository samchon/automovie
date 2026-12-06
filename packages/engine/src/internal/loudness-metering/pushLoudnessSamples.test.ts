import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ILoudnessMeterState } from "./ILoudnessMeterState";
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
    const state: ILoudnessMeterState = createLoudnessMeterState(2, false);
    pushLoudnessSamples(state, new Float64Array(2 * 4800 * 2 + 3));
    assert.equal(state.frames, 9601);
    assert.equal(state.channel, 1);
    assert.equal(state.subBlocks.length, 2);
    assert.equal(state.subBlockFrames, 1);
  });

  test("leaves the same state however the stream is split", (): void => {
    const samples: Float64Array = noise(2 * 5000 + 1);
    const whole: ILoudnessMeterState = createLoudnessMeterState(2, true);
    pushLoudnessSamples(whole, samples);
    const parts: ILoudnessMeterState = createLoudnessMeterState(2, true);
    for (const [from, to] of [[0, 1], [1, 4801], [4801, 7777], [7777, samples.length]] as const)
      pushLoudnessSamples(parts, samples.subarray(from, to));
    assert.deepEqual(parts, whole);
  });

  test("holds the sample peak when it exceeds every interpolant", (): void => {
    const state: ILoudnessMeterState = createLoudnessMeterState(1, true);
    pushLoudnessSamples(state, [0, 0.5, 0]);
    assert.ok(state.peak >= 0.5);
  });
});
