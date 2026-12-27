import type { IAutoMovieMeshSkin } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IWeightChanges } from "./IWeightChanges";
import { listWeightChanges } from "./listWeightChanges";

/** Joint and change of each entry, by vertex. */
function rows({ vertices, offsets, joints, deltas }: IWeightChanges): [number, [number, number][]][] {
  return Array.from(vertices, (vertex, at) => [
    vertex,
    Array.from(joints.subarray(offsets[at], offsets[at + 1]), (joint, i) => [joint, deltas[offsets[at]! + i]!]),
  ]);
}

describe("what packing changes in a skin", (): void => {
  test("counts a split joint once despite zero padding and tells two banks from one", (): void => {
    const source: IAutoMovieMeshSkin = {
      joints: ["hips", "spine", "chest", "head", "leftEye", "rightEye"],
      influences: 8,
      boneIndices: [0, 0, 1, 0, 2, 3, 4, 5, 5, 4, 3, 2, 1, 0, 5, 5],
      weights: [0, 1 / 8, 3 / 16, 1 / 8, 3 / 16, 1 / 8, 1 / 8, 1 / 8,
        1 / 8, 1 / 4, 1 / 4, 1 / 4, 0, 0, 1 / 8, 0],
    };
    const joints: number[] = [0, 1, 2, 3, 4, 5];
    const first: Uint8Array = Uint8Array.of(0, 1, 2, 3, 5, 4, 3, 2);
    // Retaining 3/4 of the mass gives 1/3, 1/4, 1/4 and 1/6.
    // Both recurring thirds round upward to a 24-bit mantissa of 11184811.
    const reduced: IWeightChanges = listWeightChanges({
      source, joints, indices: [first],
      weights: [Float32Array.of(1 / 3, 1 / 4, 1 / 4, 1 / 6, 1 / 4, 1 / 4, 1 / 4, 1 / 4)],
    });
    assert.deepEqual(rows(reduced), [[0, [[0, 11184811 / 33554432 - 1 / 4], [1, 1 / 16], [2, 1 / 16],
      [3, 11184811 / 67108864 - 1 / 8], [4, -1 / 8], [5, -1 / 8]]]]);
    assert.ok(Math.abs(reduced.totals[0]! - 1 / 2) <= 1 / 8388608);
    const whole: IWeightChanges = listWeightChanges({
      source, joints, indices: [first, Uint8Array.of(4, 5, 0, 0, 0, 0, 0, 0)],
      weights: [Float32Array.of(1 / 4, 3 / 16, 3 / 16, 1 / 8, 1 / 4, 1 / 4, 1 / 4, 1 / 4), Float32Array.of(1 / 8, 1 / 8, 0, 0, 0, 0, 0, 0)],
    });
    assert.deepEqual(rows(whole), []);
  });

  test("passes over an influence that packing passes over, and counts the joint that it adds", (): void => {
    // Three slots a vertex: one of a missing joint, one of a negative weight, and none at all.
    const changes: IWeightChanges = listWeightChanges({
      source: { joints: ["hips", "spine"], boneIndices: [1, 9, 0, 1, 0, 0, 0, 0, 0], weights: [0.5, 0.5, 0, 1, -1, 0, 0, 0, 0] },
      joints: [4, 5], indices: [Uint8Array.of(1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0)],
      weights: [Float32Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0)],
    });
    assert.deepEqual(rows(changes), [[0, [[1, 0.5]]], [2, [[0, 1]]]]);
    assert.deepEqual(Array.from(changes.totals), [0.5, 1]);
  });
});
