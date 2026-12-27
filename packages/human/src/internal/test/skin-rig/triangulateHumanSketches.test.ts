import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { triangulateHumanSketches } from "./triangulateHumanSketches";

const sketch: IHumanSkinSketch = {
  detail: 2, start: [10, 0, 30], end: [10, 60, 30],
  rows: [
    [[10, 20, 40], [20, 20, 30], [0, 20, 30]],
    [[10, 40, 40], [20, 40, 30], [0, 40, 30]],
  ],
};

test.each([false, true])("triangulated rows carry both sides and reverse mirrored winding, flip=%s", (flip): void => {
  const { positions, indices, surface } = triangulateHumanSketches([
    { owner: "left", sketch }, { owner: "right", sketch, mirrored: true },
  ], flip);
  assert.deepEqual(positions.slice(6, 9), [0.04, 0.02, -0.01]);
  assert.deepEqual(positions.slice(30, 33), [0.04, 0.02, 0.01]);
  assert.deepEqual(surface.owners, ["left", "right"]);
  assert.equal(surface.coordinates[6], 0);
  assert.equal(surface.coordinates[30], 1);
  // The three start triangles precede the first quad and its end triangle.
  assert.deepEqual(indices.slice(9, 15), flip ? [2, 3, 5, 5, 3, 6] : [2, 3, 6, 2, 6, 5]);
  assert.equal(indices.length, 72);
  for (let i = 0; i < 36; i += 3)
    assert.deepEqual(indices.slice(36 + i, 39 + i), [indices[i]! + 8, indices[i + 2]! + 8, indices[i + 1]! + 8]);
});
