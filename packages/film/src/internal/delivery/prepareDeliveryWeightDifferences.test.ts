import assert from "node:assert/strict";
import type { IAutoMovieMeshSkin } from "@automovie/interface";
import { test } from "vitest";

import { prepareDeliveryWeightDifferences } from "./prepareDeliveryWeightDifferences";

test("counts a split joint once despite zero padding and distinguishes two palettes of weights", (): void => {
  const source: IAutoMovieMeshSkin = {
    joints: ["hips", "spine", "chest", "head", "leftEye", "rightEye"],
    influences: 8,
    boneIndices: [0, 0, 1, 0, 2, 3, 4, 5, 5, 4, 3, 2, 1, 0, 5, 5],
    weights: [0, 1 / 8, 3 / 16, 1 / 8, 3 / 16, 1 / 8, 1 / 8, 1 / 8,
      1 / 8, 1 / 4, 1 / 4, 1 / 4, 0, 0, 1 / 8, 0],
  };
  for (const limit of [4, 8] as const) {
    const indices: Uint8Array[] = [Uint8Array.of(0, 1, 2, 3, 5, 4, 3, 2)];
    const weights: Float32Array[] = [limit === 4
      ? Float32Array.of(1 / 3, 1 / 4, 1 / 4, 1 / 6, 1 / 4, 1 / 4, 1 / 4, 1 / 4)
      : Float32Array.of(1 / 4, 3 / 16, 3 / 16, 1 / 8, 1 / 4, 1 / 4, 1 / 4, 1 / 4)];
    if (limit === 8) {
      indices.push(Uint8Array.of(4, 5, 0, 0, 0, 0, 0, 0));
      weights.push(Float32Array.of(1 / 8, 1 / 8, 0, 0, 0, 0, 0, 0));
    }
    const deltas: Float64Array = prepareDeliveryWeightDifferences(source, { indices, weights });
    const expected: Float64Array = new Float64Array(16);
    if (limit === 4) {
      // Retaining 3/4 of the mass gives 1/3, 1/4, 1/4 and 1/6.
      // Both recurring thirds round upward to a 24-bit mantissa of 11184811.
      expected.set([0, 11184811 / 33554432 - 1 / 4, 1 / 16, 0, 1 / 16,
        11184811 / 67108864 - 1 / 8, -1 / 8, -1 / 8]);
    }
    assert.deepEqual(deltas, expected);
  }
});
