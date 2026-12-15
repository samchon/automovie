import assert from "node:assert/strict";
import { test } from "vitest";

import { groupCoincidentHumanSkinVertices } from "./groupCoincidentHumanSkinVertices";
import type { ISmoothHumanSkinWeightsInput } from "./ISmoothHumanSkinWeightsInput";
import { smoothHumanSkinWeights } from "./smoothHumanSkinWeights";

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

test("work-count guard: BFS active-set dilation keeps triangle index scans constant across dilation ring counts", (): void => {
  function countIndexScans(targetSigmaMetres: number): number {
    const positions: number[] = [];
    const rawIndices: number[] = [];
    const boneIndices: number[] = [];
    const weights: number[] = [];
    for (let column: number = 0; column <= 16; ++column)
      for (const y of [0, 0.005]) {
        const joint: number = column < 8 ? 0 : 1;
        positions.push(0, y, column * 0.005);
        boneIndices.push(joint, joint, joint, joint);
        weights.push(1, 0, 0, 0);
      }
    for (let column: number = 0; column < 16; ++column) {
      const base: number = 2 * column;
      rawIndices.push(base, base + 2, base + 3, base, base + 3, base + 1);
    }
    let tri0Reads: number = 0;
    const trackedIndices: readonly number[] = new Proxy(rawIndices, {
      get(target: number[], prop: string | symbol): unknown {
        if (prop === "0") ++tri0Reads;
        return Reflect.get(target, prop);
      },
    });
    smoothHumanSkinWeights({
      vertexCount: positions.length / 3,
      positions,
      indices: trackedIndices,
      coordinates: Array.from({ length: positions.length }, (): number => 0),
      owners: ["trunk"],
      coincident: groupCoincidentHumanSkinVertices(positions, 1e5),
      jointCount: 2,
      weights,
      boneIndices,
      pelvisOriginMetres: [0, 0.9, 0],
      targetSigmaMetres,
    });
    return tri0Reads;
  }

  // `targetSigmaMetres = 0.004` gives dilateRings = 4; `0.025` saturates dilateRings = 12.
  const readsRings4: number = countIndexScans(0.004);
  const readsRings12: number = countIndexScans(0.025);
  assert.ok(readsRings4 > 0);
  // BFS dilation builds CSR once instead of rescanning every triangle per ring.
  assert.equal(readsRings12, readsRings4);
});
