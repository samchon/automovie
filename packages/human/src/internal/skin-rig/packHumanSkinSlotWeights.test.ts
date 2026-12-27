import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { packHumanSkinSlotWeights } from "./packHumanSkinSlotWeights";

const palette: readonly string[] = [
  "hips", "spine", "chest", "neck", "head", "jaw",
  "leftShoulder", "rightShoulder", "leftUpperArm", "rightUpperArm",
];

describe("the packed skin weights", (): void => {
  test("a tie across every available slot keeps unit mass in palette order", () => {
    for (const [count, slots] of [[5, 4], [9, 8], [10, 8]] as const) {
      const result = pack(new Array<number>(count).fill(1 / count), slots);
      assert.deepEqual([...result.keys()], palette.slice(0, slots));
      assert.deepEqual([...result.values()], new Array<number>(slots).fill(1 / slots));
    }
  });

  test("a tied row selects only leaders and leaves adjacent rows and empty rows alone", (): void => {
    const slots: 8 = 8;
    const count: number = palette.length;
    const accumulated: Float64Array = new Float64Array(count);
    const used: Int32Array = Int32Array.from(palette, (_, i) => count - 1 - i);
    const largest: Float64Array = new Float64Array(slots + 1);
    const indices: Int32Array = new Int32Array(count);
    const scores: Float64Array = new Float64Array(count);
    const bones: number[] = new Array<number>(slots + 2).fill(-1);
    const weights: number[] = new Array<number>(slots + 2).fill(-1);
    function write(listed: number, weight: number): void {
      accumulated.fill(weight, count - listed);
      if (listed === count) accumulated[0] = weight / 2;
      packHumanSkinSlotWeights(
        accumulated, used, listed, slots, largest, indices, scores, bones, weights, 1,
      );
      assert.ok(accumulated.every((value) => value === 0));
    }
    for (const listed of [count, count - 1]) {
      write(listed, listed === count ? 2 / 19 : 1 / 9);
      assert.deepEqual(bones, [-1, 1, 2, 3, 4, 5, 6, 7, 8, -1]);
      assert.equal(weights.length, slots + 2);
      assert.ok(weights.every((value, i) => Object.is(value, i === 0 || i > slots ? -1 : 0.125)));
      write(1, 1);
      write(listed, 1e-9);
      assert.deepEqual(bones, [-1, 9, 9, 9, 9, 9, 9, 9, 9, -1]);
      assert.deepEqual(weights, [-1, 1, 0, 0, 0, 0, 0, 0, 0, -1]);
    }
  });

  test("selecting a tied row scans at most one output width per candidate", (): void => {
    const slots: 8 = 8;
    for (const count of [32, 64]) {
      let reads: number = 0;
      const indices: Int32Array = new Proxy(new Int32Array(count), {
        get(target, key): unknown {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      });
      const bones: number[] = [];
      const weights: number[] = [];
      packHumanSkinSlotWeights(
        new Float64Array(count).fill(1 / count), Int32Array.from({ length: count }, (_, i) => count - 1 - i),
        count, slots, new Float64Array(slots + 1), indices, new Float64Array(count), bones, weights, 0,
      );
      assert.deepEqual(bones, [0, 1, 2, 3, 4, 5, 6, 7]);
      assert.equal(weights.length, slots);
      assert.ok(weights.every((value) => Object.is(value, 0.125)));
      // Projection, filtering and selection read each candidate once. A comparison
      // and a move read at most twice per retained slot, then each output is read.
      assert.ok(reads <= count * (3 + 2 * slots) + slots + 1, String(reads));
    }
  });

  test("are the sparsemax of the scores scaled by their surviving excess", (): void => {
    const rows: readonly { slots: 4 | 8; scores: readonly number[] }[] = [
      { slots: 4, scores: [0.4, 0.3, 0.15, 0.1, 0.05] },
      { slots: 4, scores: [0.31, 0.22, 0.17, 0.12, 0.09, 0.06, 0.03] },
      { slots: 4, scores: [0.2, 0.2, 0.19, 0.18, 0.13, 0.1] },
      { slots: 8, scores: [0.24, 0.18, 0.14, 0.12, 0.1, 0.08, 0.06, 0.04, 0.025, 0.015] },
    ];
    for (const { slots, scores } of rows) {
      const packed: ReadonlyMap<string, number> = pack(scores, slots);
      assert.ok(packed.size <= slots, `support ${packed.size}`);
      const first: number = [...scores].sort((a, b) => b - a)[slots]!;
      const excess: number = scores.reduce((sum, score) => sum + Math.max(score - first, 0), 0);
      sparsemax(scores.map((score) => score / excess)).forEach((expected, i): void => {
        const got: number = packed.get(palette[i]!) ?? 0;
        assert.ok(Math.abs(got - expected) < 1e-12, `${palette[i]} ${got} against ${expected}`);
      });
    }
  });

  test("keep a row that fits its slots", (): void => {
    assert.deepEqual([...pack([0.5, 0.25, 0.125, 0.125], 4).values()], [0.5, 0.25, 0.125, 0.125]);
  });

  test("drop joints that tie across the last slot together", (): void => {
    const packed: ReadonlyMap<string, number> =
      pack([0.3, 0.2, 0.15, 0.1, 0.08, 0.06, 0.02, 0.02, 0.05], 8);
    assert.ok(!packed.has("leftShoulder") && !packed.has("rightShoulder"));
    const sum: number = [...packed.values()].reduce((total, weight) => total + weight, 0);
    assert.ok(Math.abs(sum - 1) < 1e-12);
  });
});

/** Pack one row of scores given in the order of the palette. */
function pack(scores: readonly number[], slots: 4 | 8): ReadonlyMap<string, number> {
  const accumulated: Float64Array = Float64Array.from(palette, (_, i) => scores[i] ?? 0);
  const bones: number[] = [];
  const weights: number[] = [];
  packHumanSkinSlotWeights(
    accumulated, Int32Array.from(scores, (_, i) => i), scores.length, slots,
    new Float64Array(slots + 1), new Int32Array(palette.length), new Float64Array(palette.length),
    bones, weights, 0,
  );
  assert.equal(bones.length, slots);
  assert.ok(accumulated.every((score) => score === 0));
  return new Map(bones.flatMap((bone, k): [string, number][] =>
    weights[k]! > 0 ? [[palette[bone]!, weights[k]!]] : []));
}

function sparsemax(scores: readonly number[]): number[] {
  const sorted: number[] = [...scores].sort((a, b) => b - a);
  let cumulative: number = 0;
  let threshold: number = 0;
  sorted.forEach((value, i): void => {
    cumulative += value;
    if (1 + (i + 1) * value > cumulative) threshold = (cumulative - 1) / (i + 1);
  });
  return scores.map((value) => Math.max(value - threshold, 0));
}
