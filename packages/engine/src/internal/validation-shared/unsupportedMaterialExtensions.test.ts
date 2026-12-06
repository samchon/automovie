import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { unsupportedMaterialExtensions } from "./unsupportedMaterialExtensions";

describe("unsupportedMaterialExtensions", (): void => {
  test("keeps only material or texture names outside the supported four", (): void => {
    assert.deepEqual(
      unsupportedMaterialExtensions([
        "KHR_texture_transform",
        "KHR_materials_ior",
        "KHR_draco_mesh_compression",
        "KHR_lights_punctual",
        "KHR_materials_sheen",
        "EXT_texture_webp",
      ]),
      ["EXT_texture_webp", "KHR_materials_sheen"],
    );
  });

  test("matches a segment case-insensitively, deduplicates and sorts by code unit", (): void => {
    assert.deepEqual(
      unsupportedMaterialExtensions(["b_Textures", "a_MATERIAL", "b_Textures", "B_texture"]),
      ["B_texture", "a_MATERIAL", "b_Textures"],
    );
  });

  test("a name whose segment only contains a keyword is not a material one", (): void => {
    assert.deepEqual(unsupportedMaterialExtensions(["KHR_materialsx", "texturemap"]), []);
    assert.deepEqual(unsupportedMaterialExtensions([]), []);
  });
});
