import type { IAutoMovieMaterial, IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryRenderMaterial } from "./AutoMovieGeometryRenderMaterial";

function makeMaterial(id: string, over: Partial<IAutoMovieMaterial> = {}): IAutoMovieMaterial {
  return {
    id,
    name: id,
    baseColor: { r: 0.5, g: 0.4, b: 0.3, a: 1, hex: "#80664d" },
    baseColorTexture: null,
    emissive: null,
    metallic: 0,
    roughness: 0.6,
    opacity: 1,
    ...over,
  };
}

function makeModel(id: string, materials: IAutoMovieMaterial[]): IAutoMovieModel {
  return {
    id,
    name: id,
    origin: "generated",
    parts: [],
    materials,
    images: [],
    body: null,
    affordances: [],
    asset: null,
  };
}

describe("AutoMovieGeometryRenderMaterial", (): void => {
  test("alphaMode honors explicit alphaMode and selects blend iff opacity < 1 otherwise", (): void => {
    assert.equal(AutoMovieGeometryRenderMaterial.alphaMode({ opacity: 1 }), "opaque");
    assert.equal(AutoMovieGeometryRenderMaterial.alphaMode({ opacity: 0.9999 }), "blend");
    assert.equal(AutoMovieGeometryRenderMaterial.alphaMode({ opacity: 0 }), "blend");
    assert.equal(
      AutoMovieGeometryRenderMaterial.alphaMode({ alphaMode: "mask", opacity: 1 }),
      "mask",
    );
    assert.equal(
      AutoMovieGeometryRenderMaterial.alphaMode({ alphaMode: "opaque", opacity: 0.2 }),
      "opaque",
    );
  });

  test("defaultMaterial returns fresh linear surface coefficients without aliasing", (): void => {
    const a = AutoMovieGeometryRenderMaterial.defaultMaterial();
    const b = AutoMovieGeometryRenderMaterial.defaultMaterial();
    assert.deepEqual(a, b);
    assert.notEqual(a, b);
    assert.ok(a.roughness >= 0 && a.roughness <= 1);
    assert.ok(a.metallic >= 0 && a.metallic <= 1);
    a.baseColor.r = 0.99;
    assert.notEqual(b.baseColor.r, 0.99);
  });

  test("resolveMaterial deduplicates identical definitions across models regardless of order and refuses absent or conflicting ids", (): void => {
    const wood = makeMaterial("wood");
    const woodCopy = makeMaterial("wood");
    const steel = makeMaterial("steel", { metallic: 1, roughness: 0.25 });
    const m1 = makeModel("m1", [wood, steel]);
    const m2 = makeModel("m2", [woodCopy]);

    const resolved1 = AutoMovieGeometryRenderMaterial.resolveMaterial({
      material: "wood",
      models: [m1, m2],
    });
    const resolved2 = AutoMovieGeometryRenderMaterial.resolveMaterial({
      material: "wood",
      models: [m2, m1],
    });
    assert.deepEqual(resolved1, wood);
    assert.deepEqual(resolved2, wood);

    assert.throws(() =>
      AutoMovieGeometryRenderMaterial.resolveMaterial({
        material: "missing",
        models: [m1, m2],
      }),
    );

    const conflicting = makeModel("m3", [makeMaterial("wood", { roughness: 0.2 })]);
    assert.throws(() =>
      AutoMovieGeometryRenderMaterial.resolveMaterial({
        material: "wood",
        models: [m1, conflicting],
      }),
    );
  });
});
