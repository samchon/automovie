import assert from "node:assert/strict";
import { test } from "vitest";

import { notchedMaterialContactFace } from "../../test/motions/notchedMaterialContactFace";
import { prepareHumanMaterialContactLocal } from "./prepareHumanMaterialContactLocal";

test("reads a world point relative to the face's origin and normal", () => {
  const local = prepareHumanMaterialContactLocal(notchedMaterialContactFace);
  assert.deepEqual(local({ x: 8, y: 17, z: 34 }), { x: 2, y: 3, z: 4 });
});
