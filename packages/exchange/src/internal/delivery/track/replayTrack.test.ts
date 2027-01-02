import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMeasuredTrack } from "./IMeasuredTrack";
import { measureRetiming } from "./measureRetiming";
import { replayTrack } from "./replayTrack";

type Observation = readonly [second: number, value: readonly number[]];

const FRAME: number = 1001 / 24000;
/** Half a unit in the last place of a binary32 number below one. */
const ROUNDING: number = 1 / 33554432;

/** A channel of straight or held segments as a file rounds it, with observations of its source. */
function track(
  measure: IMeasuredTrack["measure"],
  law: IMeasuredTrack["law"],
  start: number,
  keys: readonly Observation[],
  observations: readonly Observation[],
): IMeasuredTrack {
  const seconds: number[] = keys.map(([second]) => second);
  return {
    law, measure, start, seconds,
    interpolation: law === "sampled" ? "LINEAR" : law,
    width: keys[0]![1].length,
    keys: keys.map(([, value]) => value),
    observed: new Map([...observations, ...keys]),
    times: Float32Array.from(seconds, (second) => second - start),
    data: Float32Array.from(keys.flatMap(([, value]) => value)),
    spline: null,
  };
}

describe("playing a written channel at the observed instants", (): void => {
  // One radian per second, reversing at frame 7. Keep the middle key
  // antipodal to its neighbors to distinguish signed and physical turns.
  function pose(time: number): number[] {
    const half: number = (7 * FRAME - Math.abs(time - 7 * FRAME)) / 2;
    return [0, Math.sin(half), 0, Math.cos(half)];
  }
  const turns: Observation[] = [
    [0, pose(0)], [7 * FRAME, pose(7 * FRAME).map((n) => -n)], [13 * FRAME, pose(13 * FRAME)],
  ];
  const observations: Observation[] = [11, 3, 9, 1, 10, 4].map((frame) => [frame * FRAME, pose(frame * FRAME)]);

  test("keeps the declared turn apart from the rounded one on interleaved reads", (): void => {
    const { worst, contradiction } = replayTrack(track("turn", "LINEAR", 0, turns, observations));
    assert.equal(contradiction, null);
    // A binary32 component and time each move by at most half an ulp here.
    assert.ok(worst && worst.maximum <= 8 * ROUNDING);
  });

  test("reads the ends of a written arc once and asks a sampled source instead of its chord", (): void => {
    let reads: number = 0;
    const plain: IMeasuredTrack = track("turn", "sampled", 0, turns, observations);
    const data: Float32Array = new Proxy(plain.data, {
      get(target: Float32Array, key: string | symbol): unknown {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const { worst, contradiction } = replayTrack({ ...plain, data });
    assert.equal(contradiction, null);
    assert.ok(reads <= 2 * 2 * 4, `${reads} reads`);
    assert.ok(worst && worst.maximum <= 8 * ROUNDING);
    // Between two of its keys the source is asked at the instant to which each of them moved.
    const answers: Observation[] = turns.map(([second]) => [Math.fround(second), pose(Math.fround(second))]);
    const moved = measureRetiming(track("turn", "sampled", 0, turns, answers));
    assert.ok(moved.maximum > 0 && moved.maximum <= 8 * ROUNDING);
  });

  describe("a line with exact dyadic keys", (): void => {
    const keys: Observation[] = [[10, [0, 0, 0]], [11, [2, -4, 1]]];
    const play = (rows: Observation[]): ReturnType<typeof replayTrack> =>
      replayTrack(track("distance", "LINEAR", 10, keys, rows));

    test("accepts the exact affine value", (): void => {
      assert.deepEqual(play([[10.25, [0.5, -1, 0.25]], [10.5, [1, -2, 0.5]]]), { worst: null, changed: false, contradiction: null });
    });

    test("states a difference below the contradiction screen without discounting it", (): void => {
      // 2^-46, about 1.4e-14, is below 64 eps times the largest component
      // key scale |0| + |-4| = 4, about 5.7e-14, yet it is a real residual.
      const error: number = 64 * Number.EPSILON;
      assert.deepEqual(play([[10.5, [1 + error, -2, 0.5]]]), { worst: { maximum: error, second: 10.5 }, changed: true, contradiction: null });
    });

    test("names the first contradicting instant and keeps the greatest difference", (): void => {
      const { worst, contradiction } = play([[10.25, [0.5, -1, 0.25]], [10.75, [1.5, -3 + 0.001, 0.75]], [10.5, [1, -2, 0.5 + 0.002]]]);
      assert.equal(contradiction, 10.75);
      assert.equal(worst?.second, 10.5);
      assert.ok(Math.abs(worst.maximum - 0.002) <= 1e-15);
    });
  });

  describe("a line with NTSC keys and values that no binary number holds", (): void => {
    // Frames 7 and 13 at 24000/1001 fps hold weights 0.1 and 0.7. Frame 9 is
    // one third of the way, where the declared affine law gives exactly 0.3.
    const second: number = 9 * FRAME;
    const keys: Observation[] = [[7 * FRAME, [0.1]], [13 * FRAME, [0.7]]];

    test.each([["the clip origin", 0], ["a local origin", 7 * FRAME]] as const)("accepts the affine value from %s", (_, start): void => {
      const { worst, contradiction } = replayTrack(track("component", "LINEAR", start, keys, [[second, [0.3]]]));
      assert.equal(contradiction, null);
      // Rounded keys and times move the value by a few units of rounding, which are stated.
      assert.ok((worst?.maximum ?? 0) <= 1e-7);
    });

    test.each([1e-9, -1e-9, 1e-6])("refuses a value off the affine law by %s", (offset): void => {
      const { worst, contradiction } = replayTrack(track("component", "LINEAR", 0, keys, [[second, [0.3 + offset]]]));
      assert.equal(contradiction, second);
      assert.ok(worst && Math.abs(worst.maximum - Math.abs(offset)) <= 1e-7);
    });
  });

  test("holds a step until its next key, however small the change", (): void => {
    const keys: Observation[] = [[0, [0.25]], [1, [0.75]]];
    const play = (value: number): ReturnType<typeof replayTrack> =>
      replayTrack(track("component", "STEP", 0, keys, [[0.5, [value]]]));
    assert.deepEqual(play(0.25), { worst: null, changed: false, contradiction: null });
    const error: number = 4096 * Number.EPSILON;
    assert.deepEqual(play(0.25 + error), { worst: { maximum: error, second: 0.5 }, changed: true, contradiction: 0.5 });
  });

  test("measures a sampled source between its keys without refusing it", (): void => {
    const { worst, contradiction } = replayTrack(track("component", "sampled", 0, [[0, [0]], [1, [2]]], [[0.5, [1.5]]]));
    assert.deepEqual(worst, { maximum: 0.5, second: 0.5 });
    assert.equal(contradiction, null);
  });

  test("advances monotonic observations in linear time without per-sample binary searches", (): void => {
    const keyCount: number = 64;
    const keys: Observation[] = Array.from(
      { length: keyCount },
      (_: unknown, i: number): Observation => [i, [i * 2, -i, i * 0.5]],
    );
    const samples: Observation[] = [];
    for (let i: number = 0; i < keyCount - 1; ++i)
      for (let j: number = 1; j <= 3; ++j) {
        const t: number = i + j / 4;
        samples.push([t, [t * 2, -t, t * 0.5]]);
      }
    const plain: IMeasuredTrack = track("distance", "LINEAR", 0, keys, samples);
    let timeReads: number = 0;
    let secondReads: number = 0;
    const times: IMeasuredTrack["times"] = new Proxy(plain.times, {
      get(target: IMeasuredTrack["times"], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++timeReads;
        return Reflect.get(target, prop);
      },
    });
    const seconds: readonly number[] = new Proxy(plain.seconds, {
      get(target: readonly number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++secondReads;
        return Reflect.get(target, prop);
      },
    });
    const result = replayTrack({ ...plain, times, seconds });
    assert.deepEqual(result, { worst: null, changed: false, contradiction: null });
    // Old O(M log K) binary search per observation reads times/seconds > 1200 times each;
    // a monotonic span cursor stays linear in M + K.
    assert.ok(timeReads <= 900, `expected <= 900 timeReads, got ${timeReads}`);
    assert.ok(secondReads <= 900, `expected <= 900 secondReads, got ${secondReads}`);
  });
});
