import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readTextureBindingAsset } from "./readTextureBindingAsset";

void test("reads a bare id and a structured reference as the same asset", () => {
  assert.equal(readTextureBindingAsset("bark"), "bark");
  assert.equal(readTextureBindingAsset({ asset: "bark", texCoord: 1, colorSpace: "srgb" }), "bark");
});
