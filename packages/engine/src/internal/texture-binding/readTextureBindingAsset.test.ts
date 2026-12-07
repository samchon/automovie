
import assert from "node:assert/strict";
import { test } from "vitest";
import { readTextureBindingAsset } from "./readTextureBindingAsset";

void test("reads a bare id and a structured reference as the same asset", () => {
  assert.equal(readTextureBindingAsset("bark"), "bark");
  assert.equal(readTextureBindingAsset({ asset: "bark", texCoord: 1, colorSpace: "srgb" }), "bark");
});
