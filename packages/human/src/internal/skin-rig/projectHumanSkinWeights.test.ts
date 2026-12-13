import assert from "node:assert/strict";
import type { AutoMovieSkinJoint } from "@automovie/interface";
import { test } from "vitest";

import { projectHumanSkinWeights } from "./projectHumanSkinWeights";

/**
 * @evidence contracts/development/common.md#meaningful-documentation The four-slot projection claims to be sparsemax of the scores scaled by their surviving excess, so its shares must be that projection and not an arbitrary truncation.
 * @evidence contracts/development/testing.md#behavioral-verification Project rows of five to seven scores, normalize the survivors and compare every joint's share with sparsemax of the scaled row; a row of four is left unchanged.
 * @evidence contracts/development/testing.md#independent-expectations Martins and Astudillo 2016, Algorithm 1, as entmax's `_sparsemax_threshold_and_support` computes it: sort descending, keep the largest k with 1 + k z_k > z_1 + ... + z_k, threshold (z_1 + ... + z_k - 1) / k. Allow 1e-12 for summation order.
 */
test("packs four slots as sparsemax of the scores scaled by their surviving excess", (): void => {
  const joints: AutoMovieSkinJoint[] = ["hips", "spine", "chest", "upperChest", "neck", "rightShoulder", "rightUpperArm"];
  const rows: number[][] = [
    [0.4, 0.3, 0.15, 0.1, 0.05],
    [0.31, 0.22, 0.17, 0.12, 0.09, 0.06, 0.03],
    [0.2, 0.2, 0.19, 0.18, 0.13, 0.1],
  ];
  const largest: Float64Array = new Float64Array(5);
  for (const scores of rows) {
    const row: Map<AutoMovieSkinJoint, number> = new Map(scores.map((w: number, i: number): [AutoMovieSkinJoint, number] => [joints[i]!, w]));
    projectHumanSkinWeights(row, largest);
    assert.ok(row.size <= 4, `support ${row.size}`);
    let sum: number = 0;
    for (const w of row.values()) sum += w;
    const fifth: number = [...scores].sort((a: number, b: number): number => b - a)[4]!;
    const excess: number = scores.reduce((a: number, w: number): number => a + Math.max(w - fifth, 0), 0);
    const expected: number[] = sparsemax(scores.map((w: number): number => w / excess));
    scores.forEach((_: number, i: number): void => {
      const got: number = (row.get(joints[i]!) ?? 0) / sum;
      assert.ok(Math.abs(got - expected[i]!) < 1e-12, `${joints[i]} ${got} against ${expected[i]}`);
    });
  }
  const four: Map<AutoMovieSkinJoint, number> = new Map([["hips", 0.5], ["spine", 0.3], ["chest", 0.15], ["neck", 0.05]]);
  projectHumanSkinWeights(four, largest);
  assert.deepEqual([...four], [["hips", 0.5], ["spine", 0.3], ["chest", 0.15], ["neck", 0.05]]);
});

function sparsemax(z: readonly number[]): number[] {
  const sorted: number[] = [...z].sort((a: number, b: number): number => b - a);
  let cumulative: number = 0;
  let support: number = 0;
  let total: number = 0;
  sorted.forEach((value: number, i: number): void => {
    cumulative += value;
    if (1 + (i + 1) * value > cumulative) {
      support = i + 1;
      total = cumulative;
    }
  });
  const threshold: number = (total - 1) / support;
  return z.map((value: number): number => Math.max(value - threshold, 0));
}
