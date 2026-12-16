import type { AutoMovieSkinJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { shareHumanBodySkinWeights } from "../body-rig/shareHumanBodySkinWeights";
import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { inpaintHumanBodyWeights } from "./inpaintHumanBodyWeights";

test("inpainting preserves a partial head mask while transferring body ratios", (): void => {
  // Both fixed rows have the same head:neck:chest ratio of 4:3:1.
  // The unconstrained solution is constant. A quarter already belongs to
  // the face, so the remaining three quarters split 3:1 across the body.
  for (const mode of ["packed", "map", "csr"] as const) {
    const rows: IHumanBodyWeightDenseRows = createHumanBodyWeightDenseRows(3);
    const map: Map<number, Map<AutoMovieSkinJoint, number>> = new Map();
    const input: IHumanBodyWeightBinding = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normals: [],
      indices: [0, 1, 2],
      coincident: Int32Array.of(0, 1, 2),
      jointPositions: new Map(),
      palette: ["head", "neck", "chest"],
      paletteIndex: new Map([["head", 0], ["neck", 1], ["chest", 2]]),
      boneIndices: [0, 2, 0, 0, 0, 1, 2, 0, 0, 1, 2, 0],
      weights: [0.25, 0.75, 0, 0, 0.5, 0.375, 0.125, 0, 0.5, 0.375, 0.125, 0],
    };
    if (mode === "map") input.denseRows = map;
    if (mode === "csr") input.denseRowsCsr = rows;
    inpaintHumanBodyWeights(input, [0]);
    const actual: number[] = [0, 0, 0];
    if (mode === "map") {
      for (const [joint, weight] of map.get(0)!)
        actual[input.paletteIndex.get(joint)!] = weight;
    } else {
      const slots: ArrayLike<number> = mode === "csr" ? rows.slots : input.boneIndices;
      const values: ArrayLike<number> = mode === "csr" ? rows.weights : input.weights;
      const count: number = mode === "csr" ? rows.counts[0]! : 4;
      for (let i: number = 0; i < count; ++i) {
        const slot: number = slots[i]!;
        actual[slot] = actual[slot]! + values[i]!;
      }
    }
    // A scalar solve and two normalizations take fewer than 16 rounded
    // operations on unit weights. All input ratios are dyadic.
    for (const [i, expected] of [0.25, 9 / 16, 3 / 16].entries())
      assert.ok(Math.abs(actual[i]! - expected) <= 16 * Number.EPSILON,
        `${mode} ${input.palette[i]} received ${actual[i]}, expected ${expected}`);
  }
});

test("body support cannot import a neighbour's face mask into the neck", (): void => {
  const rows: IHumanBodyWeightDenseRows = createHumanBodyWeightDenseRows(3);
  inpaintHumanBodyWeights({
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    normals: [],
    indices: [0, 1, 2],
    coincident: Int32Array.of(0, 1, 2),
    jointPositions: new Map(),
    palette: ["neck", "head"],
    paletteIndex: new Map([["neck", 0], ["head", 1]]),
    boneIndices: [0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
    weights: [1, 0, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0],
    denseRowsCsr: rows,
  }, [0]);
  // With only one admissible body column its normalized share is one.
  assert.equal(rows.counts[0], 1);
  assert.equal(rows.slots[0], 0);
  assert.equal(rows.weights[0], 1);
});

test("head-only support keeps the original neck binding across welded copies", (): void => {
  const rows: IHumanBodyWeightDenseRows = createHumanBodyWeightDenseRows(4);
  const input: IHumanBodyWeightBinding = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
    normals: [],
    indices: [3, 1, 2],
    coincident: Int32Array.of(0, 1, 2, 0),
    jointPositions: new Map(),
    palette: ["neck", "head"],
    paletteIndex: new Map([["neck", 0], ["head", 1]]),
    boneIndices: [0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    weights: [0.75, 0.25, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    denseRowsCsr: rows,
  };
  inpaintHumanBodyWeights(input, [0]);
  assert.equal(rows.starts[0], -1);
  const outBoneIndices: number[] = [];
  const outWeights: number[] = [];
  shareHumanBodySkinWeights({
    ...input,
    share(): void {},
    slots: 8,
    outBoneIndices,
    outWeights,
  });
  // These dyadic shares fit exactly. Both seam occurrences must use
  // the retained row even though the copy started with unit head weight.
  for (const vertex of [0, 3]) {
    const offset: number = vertex * 8;
    assert.equal(outBoneIndices[offset], 0);
    assert.equal(outBoneIndices[offset + 1], 1);
    assert.equal(outWeights[offset], 0.75);
    assert.equal(outWeights[offset + 1], 0.25);
  }
});

test("a large fan grows one row of stiffness products independently of unrelated vertices", (): void => {
  const spokes: number = 96;
  const count: number = 4096;
  const positions: number[] = new Array<number>(3 * count).fill(0);
  const indices: number[] = [];
  const boneIndices: number[] = new Array<number>(4 * count).fill(0);
  const weights: number[] = new Array<number>(4 * count).fill(0);
  for (let i: number = 0; i < spokes; ++i) {
    const angle: number = 2 * Math.PI * i / spokes;
    const v: number = 1 + i;
    positions[3 * v] = Math.cos(angle);
    positions[3 * v + 1] = Math.sin(angle);
    indices.push(0, v, 1 + (v % spokes));
    boneIndices[4 * v] = i % 3;
    weights[4 * v] = 1;
  }
  let bytes: number = 0;
  inpaintHumanBodyWeights({
    positions, normals: [], indices, weights, boneIndices,
    coincident: Int32Array.from({ length: count }, (_: unknown, i: number): number => i),
    jointPositions: new Map(),
    palette: ["hips", "spine", "chest"],
    paletteIndex: new Map([["hips", 0], ["spine", 1], ["chest", 2]]),
  }, [0], (entry: IHumanSkinSubStageProfile): void => {
    bytes = entry.counts!.quadraticRowBytes!;
  });
  // A one-spoke rotation permutes the three boundary channels. The
  // unique central value is their mean. Allow 1e-12 per unit for trig
  // roundoff and the two reductions over 96 nearly equal sectors.
  assert.deepEqual(new Set(boneIndices.slice(0, 3)), new Set([0, 1, 2]));
  for (let k: number = 0; k < 3; ++k)
    assert.ok(Math.abs(weights[k]! - 1 / 3) < 1e-12);
  // One integer and one double per touched column with <2x growth slack.
  assert.ok(bytes >= (spokes + 1) * 12 && bytes < (spokes + 1) * 24);
});

test("welded fans preserve independent boundary means across empty stiffness rows", (): void => {
  // Fourfold symmetry and linearity give the arithmetic mean at each centre.
  // The first fan has two copies of its centre and a collapsed triangle
  // touching vertex 6. Its otherwise isolated row contributes no stiffness.
  const positions: number[] = [
    -1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, 0, 0, 0, 0, 0, 0,
    0, 2, 0,
    3, -1, 0, 5, -1, 0, 5, 1, 0, 3, 1, 0, 4, 0, 0,
  ];
  const indices: number[] = [
    4, 5, 6, 0, 1, 4, 7, 8, 11, 1, 2, 5, 8, 9, 11,
    2, 3, 4, 9, 10, 11, 3, 0, 5, 10, 7, 11,
  ];
  const rows: IHumanBodyWeightDenseRows = createHumanBodyWeightDenseRows(12);
  const boneIndices: number[] = new Array<number>(48).fill(0);
  boneIndices[0] = 1;
  boneIndices[4 * 6] = 2;
  for (let v: number = 7; v <= 10; ++v) boneIndices[4 * v] = 2;
  inpaintHumanBodyWeights(
    {
      positions,
      normals: [],
      indices,
      coincident: Int32Array.of(0, 1, 2, 3, 4, 4, 6, 7, 8, 9, 10, 11),
      jointPositions: new Map(),
      palette: ["hips", "spine", "chest"],
      paletteIndex: new Map([["hips", 0], ["spine", 1], ["chest", 2]]),
      boneIndices,
      weights: Array.from({ length: 48 }, (_: unknown, i: number): number => Number(i % 4 === 0)),
      denseRowsCsr: rows,
    },
    [11, 4],
  );
  assert.equal(rows.counts[11], 1);
  assert.equal(rows.slots[rows.starts[11]!], 2);
  assert.equal(rows.counts[5], 0);
  assert.equal(rows.counts[6], 0);
  assert.equal(rows.counts[4], 2);
  const expected: number[] = [0.75, 0.25];
  for (let i: number = 0; i < 2; ++i) {
    const at: number = rows.starts[4]! + i;
    assert.ok(Math.abs(rows.weights[at]! - expected[rows.slots[at]!]!) < 1e-12);
  }
});
