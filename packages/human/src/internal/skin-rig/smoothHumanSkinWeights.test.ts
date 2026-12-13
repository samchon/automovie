import assert from "node:assert/strict";
import { test } from "vitest";

import { groupCoincidentHumanSkinVertices } from "./groupCoincidentHumanSkinVertices";
import type { ISmoothHumanSkinWeightsInput } from "./ISmoothHumanSkinWeightsInput";
import { smoothHumanSkinWeights } from "./smoothHumanSkinWeights";

/**
 * @evidence contracts/development/common.md#meaningful-documentation The outside of the final head mask can still influence rows inside it.
 * @evidence contracts/development/testing.md#behavioral-verification Diffuse from a fixed source across a split seam while smoothing a disconnected component in the full solve.
 * @evidence contracts/development/testing.md#independent-expectations Four synchronous steps carry the head at most four columns. Competing joints seven columns away affect the fourth column through the opposite side. Rows outside that support will receive an independent body transfer.
 */
test("body transfer preserves all columns reaching the head mask", (): void => {
  const positions: number[] = [];
  const indices: number[] = [];
  const coordinates: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  // Duplicate every strip seam. Only the fixed left edge of the first
  // strip carries joint zero. Neither strip shares an edge with the other.
  for (const x of [0, 0.001])
    for (let i: number = 0; i < 12; ++i) {
      const base: number = positions.length / 3;
      for (const column of [i, i + 1])
        for (const y of [1, 1.005]) {
          const fixed: boolean = x === 0 && column === 0;
          const joint: number = fixed ? 0 : column < 7 ? 1 : 2;
          positions.push(x, y, column * 0.005);
          coordinates.push(fixed ? 0 : 1 + column % 2, 0, 0);
          boneIndices.push(joint, joint, joint, joint);
          weights.push(1, 0, 0, 0);
        }
      indices.push(base, base + 2, base + 3, base, base + 3, base + 1);
    }
  const input: ISmoothHumanSkinWeightsInput = {
    vertexCount: positions.length / 3,
    positions,
    indices,
    coordinates,
    owners: ["auricle", "skin", "collar"],
    coincident: groupCoincidentHumanSkinVertices(positions, 1e5),
    jointCount: 3,
    weights,
    boneIndices,
    pelvisOriginMetres: [0, 0.9, 0],
    targetSigmaMetres: 0.001,
  };
  const full: ISmoothHumanSkinWeightsInput = {
    ...input, weights: weights.slice(), boneIndices: boneIndices.slice(),
  };
  smoothHumanSkinWeights(full);
  smoothHumanSkinWeights({ ...input, transferred: [false, true, true] });

  function share(field: ISmoothHumanSkinWeightsInput, v: number, joint: number): number {
    let result: number = 0;
    for (let k: number = 4 * v; k < 4 * v + 4; ++k)
      if (field.boneIndices[k] === joint) result += field.weights[k]!;
    return result;
  }
  for (let v: number = 0; v < input.vertexCount; ++v) {
    const column: number = Math.round(positions[3 * v + 2]! / 0.005);
    const reaches: boolean = positions[3 * v] === 0 && column <= 4;
    assert.equal(share(full, v, 0) > 0, reaches);
    if (reaches) {
      if (column === 4) assert.ok(share(full, v, 2) > 0);
      for (let j: number = 0; j < 3; ++j)
        assert.ok(Math.abs(share(input, v, j) - share(full, v, j)) <= 1e-12);
    } else {
      const original: number = column < 7 ? 1 : 2;
      assert.ok(Math.abs(share(input, v, original) - 1) <= 1e-12);
    }
  }
});

/**
 * @evidence contracts/development/testing.md#behavioral-verification Smooth a joint boundary on surfaces whose owner names contain `ear` only as a substring.
 * @evidence contracts/development/testing.md#independent-expectations Only rigid appendages are pinned. A free surface with two joints meeting along a column blends them on both sides of the boundary.
 */
test("owner names pin only by their appendage", (): void => {
  for (const owner of ["forearm", "near", "shear"]) {
    const positions: number[] = [];
    const indices: number[] = [];
    const boneIndices: number[] = [];
    const weights: number[] = [];
    for (let column: number = 0; column <= 12; ++column)
      for (const y of [0, 0.005]) {
        const joint: number = column < 6 ? 0 : 1;
        positions.push(0, y, column * 0.005);
        boneIndices.push(joint, joint, joint, joint);
        weights.push(1, 0, 0, 0);
      }
    for (let column: number = 0; column < 12; ++column) {
      const base: number = 2 * column;
      indices.push(base, base + 2, base + 3, base, base + 3, base + 1);
    }
    const input: ISmoothHumanSkinWeightsInput = {
      vertexCount: positions.length / 3,
      positions,
      indices,
      coordinates: Array.from({ length: positions.length }, (): number => 0),
      owners: [owner],
      coincident: groupCoincidentHumanSkinVertices(positions, 1e5),
      jointCount: 2,
      weights,
      boneIndices,
      pelvisOriginMetres: [0, 0.9, 0],
      targetSigmaMetres: 0.005,
    };
    smoothHumanSkinWeights(input);
    const mixed: number = Array.from(
      { length: input.vertexCount },
      (_: unknown, v: number): boolean => input.weights[4 * v]! < 1,
    ).filter(Boolean).length;
    assert.ok(mixed > 0, `${owner} stayed pinned`);
  }
});
