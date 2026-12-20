import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { subdivisionVertexMask } from "./subdivisionVertexMask";

describe("subdivisionVertexMask", () => {
  test("keeps the parent rule while the child level stays in the same rule class", () => {
    assert.deepEqual(subdivisionVertexMask([0, 0, 0, 0], 4), { vertex: 0.5, edges: [1 / 16, 1 / 16, 1 / 16, 1 / 16], faces: [1 / 16, 1 / 16, 1 / 16, 1 / 16] });
    // A dart uses the smooth rule at both levels.
    assert.deepEqual(subdivisionVertexMask([0.5, 0, 0, 0], 4).vertex, 0.5);
    assert.deepEqual(subdivisionVertexMask([2, 0, 2, 0], 4), { vertex: 0.75, edges: [0.125, 0, 0.125, 0], faces: [0, 0, 0, 0] });
  });

  test("treats one sharp edge as a dart and keeps a boundary crease and a corner on an open fan", () => {
    const smooth = { vertex: 0.5, edges: [1 / 16, 1 / 16, 1 / 16, 1 / 16], faces: [1 / 16, 1 / 16, 1 / 16, 1 / 16] };
    assert.deepEqual(subdivisionVertexMask([3, 0, 0, 0], 4), smooth);
    // Two boundary edges at sharpness 10 around two faces: the crease mask.
    assert.deepEqual(subdivisionVertexMask([10, 0, 10], 2), { vertex: 0.75, edges: [0.125, 0, 0.125], faces: [0, 0] });
    // Three sharp edges keep the vertex where it is.
    assert.deepEqual(subdivisionVertexMask([10, 10, 10], 2), { vertex: 1, edges: [0, 0, 0], faces: [0, 0] });
  });

  test("blends a decaying crease into the smooth rule by the mean sharpness that reaches zero", () => {
    // Crease (3/4, 1/8, 0) and smooth (1/2, 1/16, 1/16) masks, each weighted one half.
    assert.deepEqual(subdivisionVertexMask([0.5, 0, 0.5, 0], 4), {
      vertex: 0.625,
      edges: [3 / 32, 1 / 32, 3 / 32, 1 / 32],
      faces: [1 / 32, 1 / 32, 1 / 32, 1 / 32],
    });
    // A sharpness of one and above weighs the parent rule fully.
    assert.deepEqual(subdivisionVertexMask([1, 0, 1, 0], 4).vertex, 0.75);
  });

  test("blends a decaying corner into the crease that remains", () => {
    // Edges 0 and 2 stay sharp; edge 1 decays from 0.25: weight 1/4 corner, 3/4 crease.
    const mask = subdivisionVertexMask([3, 0.25, 3, 0], 4);
    assert.deepEqual([mask.vertex, mask.edges], [0.25 + 0.5625, [0.09375, 0, 0.09375, 0]]);
  });
});
