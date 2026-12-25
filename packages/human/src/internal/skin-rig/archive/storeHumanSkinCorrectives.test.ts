import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { restoreHumanSkinCorrectives } from "./restoreHumanSkinCorrectives";
import { storeHumanSkinCorrectives } from "./storeHumanSkinCorrectives";

const folds: IAutoMovieMeshSkinCorrectives.IFold[] = [{
  center: { x: 0, y: 0, z: 0 }, radius: { x: 1, y: 1, z: 1 }, plateau: 0.38, share: 0.5, passes: 2,
  swings: [{ bone: "spine", parent: "hips", axis: { x: 0, y: 1, z: 0 }, toward: { x: 1, y: 0, z: 0 } }],
  from: 0.3, to: 0.9,
}];

test("the moved vertices and the folds come back as they were", (): void => {
  for (const moved of [[], [0], [1, 7, 8, 10]]) {
    const stored = storeHumanSkinCorrectives({ moved, folds }, 11);
    assert.equal(stored.movedBits.length, 2);
    const back = restoreHumanSkinCorrectives(stored, 11);
    assert.deepEqual(Array.from(back.moved), moved);
    assert.deepEqual(back.folds, folds);
  }
});

test("vertices out of order or past the body are refused", (): void => {
  for (const moved of [[2, 1], [1, 1], [11], [-1], [0.5]])
    assert.throws(() => storeHumanSkinCorrectives({ moved, folds }, 11), /do not match/u);
  const stored = storeHumanSkinCorrectives({ moved: [10], folds }, 11);
  for (const count of [10, 20]) assert.throws(() => restoreHumanSkinCorrectives(stored, count), /do not match/u);
});
