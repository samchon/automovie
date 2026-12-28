import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITruePeaks } from "./ITruePeaks";
import { measureTruePeakFrames } from "./measureTruePeakFrames";
import { prepareTruePeaks } from "./prepareTruePeaks";

/** Three bursts of one level each in 1,200 frames of stereo, and how often a sample is read. */
function bursts(): {
  readonly samples: Float32Array;
  readonly pcm: Float32Array;
  readonly reads: () => number;
} {
  const samples: Float32Array = new Float32Array(2_400);
  for (const [at, level] of [[200, 1], [600, 0.3], [1_000, 0.1]] as const)
    for (let frame: number = 0; frame < 40; ++frame)
      samples[2 * (at + frame) + 1] = level * Math.sin(frame * 0.9);
  let reads: number = 0;
  const pcm: Float32Array = new Proxy(samples, {
    get: (target, key): unknown => {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, target);
    },
  });
  return { samples, pcm, reads: (): number => reads };
}

test("the peaks of a mix are those that a whole measurement gives, over any floor", () => {
  const { samples: pcm } = bursts();
  const exact: Float32Array = new Float32Array(1_200);
  const largest: number = measureTruePeakFrames(pcm, exact);
  const peaks: ITruePeaks = prepareTruePeaks(pcm, 2);
  assert.equal(peaks.largest, largest);
  assert.equal(peaks.samplePeak, pcm.reduce((most, value) => Math.max(most, Math.abs(value)), 0));
  for (const floor of [0.5, 0.2, 0.7, 0.05, 0])
    for (const [frame, peak] of peaks.above(floor).entries())
      assert.ok(peak === exact[frame] || (peak === 0 && exact[frame]! <= floor), `${frame}`);
});

test("each block is measured once for all gains of a master", () => {
  const { pcm, reads } = bursts();
  const peaks: ITruePeaks = prepareTruePeaks(pcm, 2);
  const cost = (floor: number): number => {
    const before: number = reads();
    peaks.above(floor);
    return reads() - before;
  };
  assert.equal(cost(0.8), 0);
  // The second burst is asked for with the first lower floor, the third with the next one.
  const second: number = cost(0.25);
  assert.ok(second > 0);
  assert.equal(cost(0.25), 0);
  assert.equal(cost(0.5), 0);
  const third: number = cost(0.05);
  assert.ok(third > 0);
  assert.equal(cost(0), 0);
  // Each measurement of the scaled mix reads both bursts anew, and the first one.
  const before: number = reads();
  measureTruePeakFrames(pcm, new Float32Array(1_200), 0.05);
  assert.ok(reads() - before > second + third);
});
