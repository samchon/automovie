import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMaterial, IAutoMovieModel } from "@automovie/interface";

import { validateModel } from "./validateModel";

const WHITE = { r: 1, g: 1, b: 1, a: null, hex: null };

const MAT: IAutoMovieMaterial = {
  id: "matte",
  name: "Matte",
  baseColor: WHITE,
  metallic: 0,
  roughness: 0.5,
  emissive: null,
  opacity: 1,
  baseColorTexture: null,
};

const VALID_MODEL: IAutoMovieModel = {
  id: "box-prop",
  name: "Box Prop",
  origin: "generated",
  skeleton: null,
  materials: [MAT],
  parts: [
    {
      id: "body",
      name: "Body",
      geometry: {
        type: "primitive",
        shape: { type: "box", width: 1, height: 1, depth: 1 },
      },
      material: "matte",
      attachedBone: null,
      transform: null,
    },
  ],
  asset: null,
  body: null,
};

describe("validateModel", (): void => {
  test("admits a valid primitive model with resolved material references", (): void => {
    assert.deepEqual(validateModel({ model: VALID_MODEL }), { success: true });
  });

  test("refuses empty parts, unresolved part materials/bones, duplicate ids, and opaque materials with opacity < 1", (): void => {
    const emptyParts = validateModel({ model: { ...VALID_MODEL, parts: [] } });
    assert.equal(emptyParts.success, false);

    const broken = validateModel({
      model: {
        ...VALID_MODEL,
        materials: [
          { ...MAT, alphaMode: "opaque", opacity: 0.5 },
          { ...MAT, id: "matte" },
        ],
        parts: [
          {
            ...VALID_MODEL.parts[0]!,
            material: "missing-mat",
            attachedBone: "hips",
          },
        ],
      },
    });
    assert.equal(broken.success, false);
    if (broken.success) return;

    const paths = broken.violations.map((v) => v.path);
    assert.ok(paths.includes("$input.materials[1].id"));
    assert.ok(paths.includes("$input.parts[0].material"));
    assert.ok(paths.includes("$input.parts[0].attachedBone"));
    assert.ok(paths.includes("$input.materials[0].opacity"));
  });
});
