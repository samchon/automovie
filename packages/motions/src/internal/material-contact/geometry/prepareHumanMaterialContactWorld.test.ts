import assert from "node:assert/strict";
import { test } from "vitest";

import { notchedMaterialContactFace } from "../../test/motions/notchedMaterialContactFace";
import { prepareHumanMaterialContactWorld } from "./prepareHumanMaterialContactWorld";

test("places a face-local point by turning it before translating it", () => {
  const world = prepareHumanMaterialContactWorld(notchedMaterialContactFace);
  assert.deepEqual(world({ x: 1, y: 2, z: 3 }), { x: 9, y: 18, z: 33 });
});
