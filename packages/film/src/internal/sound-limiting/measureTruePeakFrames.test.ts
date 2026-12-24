import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { measureTruePeakFrames } from "./measureTruePeakFrames";
import { TRUE_PEAK_HALF_PHASE } from "./TRUE_PEAK_HALF_PHASE";
import { TRUE_PEAK_QUARTER_PHASE } from "./TRUE_PEAK_QUARTER_PHASE";
import { TRUE_PEAK_THREE_QUARTER_PHASE } from "./TRUE_PEAK_THREE_QUARTER_PHASE";
import { truePeakBetween } from "./truePeakBetween";

/** A stereo master of `frames` frames with one left-channel sample at `at`. */
function impulse(frames: number, at: number, value: number = 1): Float32Array {
  const pcm: Float32Array = new Float32Array(frames * 2);
  pcm[at * 2] = value;
  return pcm;
}

describe("truePeakBetween", (): void => {
  test("an impulse at x[n − 11 + t] reads back each phase's tap t", (): void => {
    for (const t of [0, 11, 12, 23]) {
      const window: number[] = Array(24).fill(0);
      window[t] = 1;
      assert.equal(
        truePeakBetween(window, 0, 1),
        Math.max(
          Math.abs(TRUE_PEAK_QUARTER_PHASE[t]!),
          Math.abs(TRUE_PEAK_HALF_PHASE[t]!),
          Math.abs(TRUE_PEAK_THREE_QUARTER_PHASE[t]!),
        ),
      );
    }
  });

  test("a constant signal passes at unit DC gain to within a percent", (): void => {
    assert.ok(Math.abs(truePeakBetween(Array(24).fill(1), 0, 1) - 1) < 0.01);
  });

  test("a stride reads one channel of interleaved samples", (): void => {
    const mono: number[] = Array.from({ length: 24 }, (_, i: number): number => Math.sin(i));
    const stereo: number[] = mono.flatMap((x: number): number[] => [x, 9]);
    assert.equal(truePeakBetween(stereo, 0, 2), truePeakBetween(mono, 0, 1));
  });
});

describe("measureTruePeakFrames", (): void => {
  test("silence measures zero everywhere", (): void => {
    const peaks: Float32Array = new Float32Array(40);
    assert.equal(measureTruePeakFrames(new Float32Array(80), peaks), 0);
    assert.deepEqual([...peaks], Array(40).fill(0));
  });

  test("an impulse measures the same at an edge as in the middle", (): void => {
    const middle: Float32Array = new Float32Array(60);
    const edge: Float32Array = new Float32Array(60);
    measureTruePeakFrames(impulse(60, 30), middle);
    measureTruePeakFrames(impulse(60, 2), edge);
    for (let d: number = -2; d <= 11; ++d) assert.equal(edge[2 + d], middle[30 + d], `offset ${d}`);
  });

  test("each frame's peak is the largest of its channels, for any number of them", (): void => {
    const mono: Float32Array[] = [30, 3, 57].map((at, n): Float32Array => {
      const one: Float32Array = new Float32Array(60);
      one[at] = 0.9 - 0.2 * n;
      return one;
    });
    const alone: Float32Array[] = mono.map((one): Float32Array => {
      const peaks: Float32Array = new Float32Array(60);
      measureTruePeakFrames(one, peaks, undefined, 1);
      return peaks;
    });
    const all: Float32Array = new Float32Array(60);
    measureTruePeakFrames(Float32Array.from({ length: 180 }, (_, n): number => mono[n % 3]![Math.floor(n / 3)]!), all, undefined, 3);
    assert.deepEqual([...all], [...all.keys()].map((n): number => Math.max(...alone.map((peaks): number => peaks[n]!))));
  });

  test("the largest frame peak is at least the sample peak of either channel", (): void => {
    const pcm: Float32Array = impulse(60, 30, -0.5);
    pcm[41] = 0.75;
    const peaks: Float32Array = new Float32Array(60);
    const largest: number = measureTruePeakFrames(pcm, peaks);
    assert.equal(largest, Math.max(...peaks));
    assert.ok(peaks[20]! >= 0.75 && peaks[30]! >= 0.5);
  });
});
