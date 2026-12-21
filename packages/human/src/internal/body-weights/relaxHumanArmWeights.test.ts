import type { AutoMovieSkinJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { packHumanBodySkinWeights } from "./packHumanBodySkinWeights";
import { relaxHumanArmWeights } from "./relaxHumanArmWeights";

// The moving vertex has two equidistant neighbours on each side.
// Its seam copy supplies the second triangle and has no private row.
function fixture(side: "left" | "right"): IHumanBodyWeightBinding {
  const palette: AutoMovieSkinJoint[] = [
    `${side}UpperArm`, `${side}UpperArmTwist1`, `${side}Shoulder`, "chest", "neck", "hips",
  ];
  const rows = createHumanBodyWeightDenseRows(6);
  rows.starts[0] = 0;
  rows.counts[0] = 5;
  rows.slots.set([0, 1, 2, 3, 4]);
  rows.weights.set([0.2, 0.4, 0.05, 0.15, 0.2]);
  rows.length = 5;
  const weights = new Float64Array(24);
  const boneIndices = new Int32Array(24);
  for (const v of [1, 2, 4, 5]) {
    weights[4 * v] = 1;
    boneIndices[4 * v] = v < 3 ? 0 : 3;
  }
  const z = side === "right" ? 1 : -1;
  return {
    palette, paletteIndex: new Map(palette.map((name, i) => [name, i])),
    jointPositions: new Map(), normals: new Float64Array(18),
    positions: [0, 0, z, 1, 0, z, 0, 1, z, 0, 0, z, -1, 0, z, 0, -1, z],
    indices: [0, 1, 2, 3, 4, 5],
    coincident: Int32Array.of(0, 1, 2, 0, 4, 5),
    weights, boneIndices, rows,
  };
}

function pack(input: IHumanBodyWeightBinding) {
  const indices: number[] = [], weights: number[] = [];
  packHumanBodySkinWeights({
    ...input, boneIndices: Array.from(input.boneIndices), weights: Array.from(input.weights),
    slots: 8, outBoneIndices: indices, outWeights: weights,
  });
  return { indices, weights };
}

for (const side of ["left", "right"] as const)
  test(`the ${side} arm shares a seam and keeps twist, carrier and unrelated weights`, () => {
    const input = fixture(side);
    const fixed = Array.from(input.weights);
    const { indices, weights } = pack(input);
    const anchored = weights.slice(8, 24);
    relaxHumanArmWeights(input, indices, weights);
    assert.deepEqual(weights.slice(8, 24), anchored);
    assert.deepEqual(weights.slice(0, 8), weights.slice(24, 32));
    const w = input.palette.map((_, slot) => weights.slice(0, 8).reduce(
      (sum, weight, k) => sum + (indices[k] === slot ? weight : 0), 0,
    ));
    assert.ok(Math.abs(w[0]! + w[1]! - 0.4) < 1e-14);
    assert.equal(w[1], 2 * w[0]!);
    assert.ok(Math.abs(w[3]! - 3 * w[2]!) < 1e-14);
    assert.equal(w[4], 0.2);
    assert.ok(Math.abs(w.reduce((a, b) => a + b) - 1) < 1e-14);
    assert.deepEqual(Array.from(input.weights), fixed);
    assert.equal(input.rows.starts[3], -1);
  });

test("an isolated row or a pure upper arm cannot acquire torso influences", () => {
  for (const isolated of [false, true]) {
    const input = fixture("right");
    if (isolated) input.indices = [];
    else input.rows.weights.set([0.5, 0.5, 0, 0, 0]);
    const { indices, weights } = pack(input);
    const original = weights.slice();
    relaxHumanArmWeights(input, indices, weights);
    assert.deepEqual(weights, original);
  }
});

test("a uniform deltoid component needs no external anchor", () => {
  const input = fixture("right");
  const { indices, weights } = pack(input);
  input.indices = [0, 1, 2];
  for (const v of [1, 2]) {
    input.rows.starts[v] = 0;
    indices.copyWithin(8 * v, 0, 8);
    weights.copyWithin(8 * v, 0, 8);
  }
  const before = weights.slice();
  relaxHumanArmWeights(input, indices, weights);
  assert.deepEqual(weights.slice(0, 8), weights.slice(24, 32));
  for (const v of [0, 1, 2]) {
    const row = weights.slice(8 * v, 8 * v + 8);
    assert.ok(Math.abs(row.reduce((sum, w) => sum + w, 0) - 1) < 1e-14);
    // The uniform 3/4 share becomes 39/64 under the symmetric cubic.
    const arm = row.reduce((sum, w, i) => sum + (indices[8 * v + i]! < 2 ? w : 0), 0);
    assert.ok(Math.abs(arm - 0.8 * 39 / 64) < 1e-14);
    assert.equal(row[indices.slice(8 * v, 8 * v + 8).indexOf(4)], 0.2);
  }
  assert.deepEqual(weights.slice(32), before.slice(32));
});

test("a small positive chest influence preserves the packed row mass", () => {
  const input = fixture("right");
  const { indices, weights } = pack(input);
  for (const v of [0, 3]) {
    indices.splice(8 * v, 8, 0, 3, 4, 0, 0, 0, 0, 0);
    weights.splice(8 * v, 8, 0.8 - 1e-10, 1e-10, 0.2, 0, 0, 0, 0, 0);
  }
  relaxHumanArmWeights(input, indices, weights);
  assert.deepEqual(weights.slice(0, 8), weights.slice(24, 32));
  assert.equal(weights[2], 0.2);
  assert.ok(Math.abs(weights[0]! + weights[1]! - 0.8) < 1e-14);
});

test("unrelated fixed weights do not pull a deltoid seam toward the trunk", () => {
  for (const extra of [0.25, 0.75, 1]) {
    const input = fixture("left");
    const { indices, weights } = pack(input);
    for (const v of [1, 2]) {
      indices[8 * v + 1] = 4;
      weights[8 * v] = 1 - extra;
      weights[8 * v + 1] = extra;
    }
    const fixed = weights.slice(8, 24);
    relaxHumanArmWeights(input, indices, weights);
    const arm = weights.slice(0, 8).reduce(
      (sum, w, i) => sum + (indices[i]! < 2 ? w : 0), 0,
    );
    assert.ok(Math.abs(arm - (extra === 1 ? 0 : 0.4)) < 1e-14);
    assert.deepEqual(weights.slice(8, 24), fixed);
    assert.deepEqual(weights.slice(0, 8), weights.slice(24, 32));
  }
});

test("an uneven deltoid fan reproduces a linear ramp across its seam", () => {
  const input = fixture("right");
  input.positions = [0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 0, 1, -1, 0, 1, 0, -1, 1];
  input.indices = [0, 1, 2, 0, 2, 4, 3, 4, 5, 3, 5, 1];
  const { indices, weights } = pack(input);
  // The anchored arm fraction is (1 + x) / 2 on the surrounding ring.
  indices[41] = 0;
  weights[40] = 0.5;
  weights[41] = 0.5;
  relaxHumanArmWeights(input, indices, weights);
  const arm = weights.slice(0, 8).reduce(
    (sum, w, i) => sum + (indices[i]! < 2 ? w : 0), 0,
  );
  assert.ok(Math.abs(arm - 0.4) < 1e-14);
  assert.deepEqual(weights.slice(0, 8), weights.slice(24, 32));
});
