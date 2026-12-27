import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanNeckSkin } from "./prepareHumanNeckSkin";

test("neck positions rotate in millimetres while normals keep their scale and winding", (): void => {
  const skin = prepareHumanNeckSkin({
    positions: Float64Array.of(1, 2, -3, 2, 2, -3, 1, 3, -3),
    normals: Float64Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1),
    indices: Uint32Array.of(0, 1, 2, 0, 2, 1, 0, 0, 1),
  });
  assert.deepEqual(skin.face(0).points, [[3000, 2000, 1000], [3000, 2000, 2000], [3000, 3000, 1000]]);
  assert.deepEqual([...skin.normals.slice(0, 3)], [-1, 0, 0]);
  assert.equal(skin.face(0).sign, 3_000_000);
  assert.equal(skin.face(1).sign, -3_000_000);
  assert.equal(skin.face(2).sign, 0);
});
