import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { applyTruePeakGain } from "./applyTruePeakGain";

function apply(required: number[], lookAhead: number, release: number) {
  const pcm: Float32Array = new Float32Array(required.length * 2).fill(1);
  const smallest: number = applyTruePeakGain(
    pcm,
    Float32Array.from(required),
    new Float32Array(required.length + lookAhead),
    lookAhead,
    release,
  );
  return { smallest, left: [...pcm.filter((_, i: number): boolean => i % 2 === 0)], pcm };
}

describe("applyTruePeakGain", (): void => {
  test("retains only live releases and agrees with a direct hold at both edges", (): void => {
    const work: number[][] = [];
    for (const frames of [8, 16]) {
      for (const ahead of [0, 3, 20]) {
        const required = Float32Array.from({ length: frames }, (_, i) =>
          i === 0 || i === frames - 1 ? 0.3 : i % 3 === 0 ? 0.6 : 1);
        const actual = new Float32Array(2 * frames).fill(1);
        const expected = actual.slice();
        // A direct minimum per window, a binary64 recurrence, then a
        // Float32 value for the attack's running sum.
        const gains = new Float32Array(frames + ahead);
        let released = 1;
        let sum = 0;
        let least = 1;
        for (let i = 0; i < gains.length; ++i) {
          let hold = 1;
          for (let j = i - ahead; j <= i; ++j)
            hold = Math.min(hold, required[j] ?? 1);
          released = Math.min(hold, released + (1 - released) * 0.137);
          gains[i] = released;
          sum += gains[i]!;
          if (i < ahead) continue;
          const gain = sum / (ahead + 1);
          least = Math.min(least, gain);
          expected[2 * (i - ahead)] = expected[2 * (i - ahead) + 1] = gain;
          sum -= gains[i - ahead]!;
        }
        let last = -1;
        let reads = 0;
        const scratch = new Proxy(new Float32Array(frames + ahead).fill(-1), {
          get(target, key) {
            if (typeof key === "string" && /^\d+$/u.test(key)) reads++;
            return Reflect.get(target, key);
          },
          set(target, key, value) {
            last = Math.max(last, Number(key));
            return Reflect.set(target, key, value);
          },
        });
        const smallest = applyTruePeakGain(actual, required, scratch, ahead, 0.137);
        assert.deepEqual(actual, expected);
        assert.equal(smallest, least);
        work.push([last + 1, reads, ahead, frames]);
      }
    }
    assert.ok(work.every(([slots, reads, ahead, frames]) =>
      slots! <= ahead! + 1 && reads! <= frames!), JSON.stringify(work));
  });

  test("without look-ahead and with instant release the gain is the requirement", (): void => {
    const { smallest, left } = apply([1, 0.5, 1], 0, 1);
    assert.equal(smallest, 0.5);
    assert.deepEqual(left, [1, 0.5, 1]);
  });

  test("the attack is a straight ramp of held minima that reaches the peak's gain at the peak", (): void => {
    // Held minima over 3 frames: 1 1 1 ½ ½ ½ 1 1 for virtual frames −2 … 5;
    // each frame's gain is the mean of its own and the two before.
    const { smallest, left } = apply([1, 1, 1, 0.5, 1, 1], 2, 1);
    assert.equal(smallest, 0.5);
    assert.deepEqual(
      left,
      [1, 2.5 / 3, 2 / 3, 0.5, 2 / 3, 2.5 / 3].map((gain: number): number => Math.fround(gain)),
    );
  });

  test("a slow release recovers toward one by its factor per frame", (): void => {
    const { left } = apply([0.5, 1, 1], 0, 0.5);
    // Released: ½, then ½ + ½·½ = ¾, then ¾ + ¼·½ = ⅞.
    assert.deepEqual(left, [0.5, 0.75, 0.875]);
  });

  test("both channels get the same gain and unity frames are untouched", (): void => {
    const { pcm } = apply([1, 0.25], 0, 1);
    assert.deepEqual([...pcm], [1, 1, 0.25, 0.25]);
  });
});
