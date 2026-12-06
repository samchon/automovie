import type { IAutoMovieMaterial } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { materialTextureSlots } from "./materialTextureSlots";

const slots = (material: object): [string, string][] =>
  materialTextureSlots(material as IAutoMovieMaterial).map((slot): [string, string] => [
    slot.path,
    slot.colorSpace,
  ]);

describe("materialTextureSlots", (): void => {
  test("an untextured material has no slots", (): void => {
    assert.deepEqual(slots({ id: "m", baseColorTexture: null, normalTexture: undefined }), []);
  });

  test("lists own slots in fixed order, then anisotropy, then each overlay", (): void => {
    assert.deepEqual(
      slots({
        id: "m",
        thicknessTexture: "thick",
        normalTexture: "normal",
        baseColorTexture: "albedo",
        emissiveTexture: "glow",
        anisotropy: { strength: 1, rotation: 0, texture: "flow" },
        overlays: [
          { strength: 1, baseColorTexture: "dirt", normalTexture: null },
          { strength: 1, normalTexture: "scratch" },
        ],
      }),
      [
        [".baseColorTexture", "srgb"],
        [".normalTexture", "linear"],
        [".emissiveTexture", "srgb"],
        [".thicknessTexture", "linear"],
        [".anisotropy.texture", "linear"],
        [".overlays[0].baseColorTexture", "srgb"],
        [".overlays[1].normalTexture", "linear"],
      ],
    );
  });

  test("each slot's reference carries the slot's decoding intent", (): void => {
    for (const slot of materialTextureSlots({
      id: "m",
      baseColorTexture: "albedo",
      metallicRoughnessTexture: "orm",
    } as unknown as IAutoMovieMaterial))
      assert.equal(slot.reference.colorSpace, slot.colorSpace);
  });
});
