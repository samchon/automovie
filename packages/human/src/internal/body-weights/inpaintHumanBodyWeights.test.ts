import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { inpaintHumanBodyWeights } from "./inpaintHumanBodyWeights";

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
