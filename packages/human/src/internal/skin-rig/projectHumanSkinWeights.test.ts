import assert from "node:assert/strict";
import type { AutoMovieSkinJoint } from "@automovie/interface";
import { test } from "vitest";

import { packHumanSkinWeights } from "./packHumanSkinWeights";
import { projectHumanSkinWeights } from "./projectHumanSkinWeights";
import { swapSkinJointSide } from "./swapSkinJointSide";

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

test("packs eight slots as Martins and Astudillo Proposition 1 sparsemax and keeps mirror symmetry", (): void => {
  const joints: AutoMovieSkinJoint[] = [
    "upperChest",
    "rightShoulder",
    "rightPectoral",
    "rightLatissimus",
    "rightUpperArm",
    "rightUpperArmFront",
    "rightUpperArmBack",
    "rightUpperArmInner",
    "rightUpperArmOuter",
    "spine",
  ];
  const scores: number[] = [0.24, 0.18, 0.14, 0.12, 0.10, 0.08, 0.06, 0.04, 0.025, 0.015];
  const row: Map<AutoMovieSkinJoint, number> = new Map(
    scores.map((w: number, i: number): [AutoMovieSkinJoint, number] => [joints[i]!, w]),
  );
  const largest: Float64Array = new Float64Array(9);
  projectHumanSkinWeights(row, largest, 8);
  assert.equal(row.size, 8);
  const packed = packHumanSkinWeights(row, 8, "hips", swapSkinJointSide);
  assert.equal(packed.joints.length, 8);
  assert.equal(packed.weights.length, 8);
  const ninth: number = scores[8]!;
  const excess: number = scores.reduce((a: number, w: number): number => a + Math.max(w - ninth, 0), 0);
  const expected: number[] = sparsemax(scores.map((w: number): number => w / excess));
  const packedMap: Map<AutoMovieSkinJoint, number> = new Map();
  for (let k: number = 0; k < 8; ++k) packedMap.set(packed.joints[k]!, packed.weights[k]!);
  scores.forEach((_: number, i: number): void => {
    const got: number = packedMap.get(joints[i]!) ?? 0;
    assert.ok(Math.abs(got - expected[i]!) < 1e-12, `${joints[i]}: ${got} vs ${expected[i]}`);
  });
  // Nine-entry midline tie at slot 8/9 drops both mirrored sides together.
  const midline: Map<AutoMovieSkinJoint, number> = new Map([
    ["hips", 0.3],
    ["spine", 0.2],
    ["chest", 0.15],
    ["upperChest", 0.1],
    ["neck", 0.08],
    ["head", 0.07],
    ["jaw", 0.06],
    ["leftShoulder", 0.02],
    ["rightShoulder", 0.02],
  ]);
  const sym = packHumanSkinWeights(midline, 8, "hips", swapSkinJointSide);
  assert.ok(!sym.joints.includes("leftShoulder") && !sym.joints.includes("rightShoulder"));
  assert.ok(Math.abs(sym.weights.reduce((a: number, b: number): number => a + b, 0) - 1) < 1e-12);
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
