import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMaterialExtension } from "./isMaterialExtension";

describe("isMaterialExtension", (): void => {
  test("matches an underscore segment naming materials or textures, in any case", (): void => {
    for (const name of ["KHR_materials_clearcoat", "KHR_texture_transform", "EXT_Textures_x", "material"])
      assert.equal(isMaterialExtension(name), true, name);
    for (const name of ["KHR_lights_punctual", "KHR_materialsvariants", "EXT_meshopt_compression"])
      assert.equal(isMaterialExtension(name), false, name);
  });
});
