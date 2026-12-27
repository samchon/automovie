import type { IAutoMovieModel } from "@automovie/interface";
import { AutoMovieRenderSemanticMask } from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F1_PARAMETERS } from "./F1_PARAMETERS";
import { buildExplicitModelScene } from "./buildExplicitModelScene";
import { HUMAN_SHAPE_REGIONS } from "./capture/HUMAN_SHAPE_REGIONS";
import { subjects } from "./shapeSubjects";

test("capture without props offers the same named adult shapes as direct inspection", (): void => {
  const offered = subjects(null);
  assert.deepEqual(Object.keys(offered), Object.keys(subjects()));
  assert.equal(typeof offered["caio.shape.neck.lined"]?.create, "function");
  assert.equal(typeof offered["imani.shape.trunk"]?.create, "function");
  assert.equal(typeof offered["shape"]?.create, "function");
  assert.deepEqual(Object.keys(subjects(F1_PARAMETERS)), Object.keys(HUMAN_SHAPE_REGIONS));
});

test("explicit shape scenes bind every part to a distinct semantic mask colour", (): void => {
  const model: IAutoMovieModel = {
    id: "head",
    name: null,
    origin: "generated",
    asset: null,
    body: null,
    materials: [{
      id: "clay",
      name: null,
      baseColor: { r: 0.62, g: 0.58, b: 0.55, a: 1, hex: null },
      opacity: 1,
      metallic: 0,
      roughness: 0.8,
      emissive: null,
      baseColorTexture: null,
    }],
    parts: [
      {
        id: "head",
        name: null,
        material: "clay",
        attachedBone: null,
        transform: null,
        geometry: {
          type: "mesh",
          mesh: {
            positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
            normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
            uvs: null,
            indices: [0, 1, 2],
            skin: null,
          },
        },
      },
      {
        id: "noseWing.right",
        name: null,
        material: "clay",
        attachedBone: null,
        transform: null,
        geometry: {
          type: "mesh",
          mesh: {
            positions: [0, 0, 1, 1, 0, 1, 0, 1, 1],
            normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
            uvs: null,
            indices: [0, 1, 2],
            skin: null,
          },
        },
      },
    ],
  };
  const drawn = buildExplicitModelScene(model);
  try {
    const binding = AutoMovieRenderSemanticMask.of(drawn.scene);
    assert.ok(binding);
    assert.deepEqual(
      binding.mask.entries.map(({ id, label }) => [id, label]),
      [["part:head", "head"], ["part:noseWing.right", "noseWing.right"]],
    );
    const colors = binding.mask.entries.map(({ color }) => color);
    assert.equal(new Set(colors).size, 2);
    assert.ok(colors.every((color) => color !== binding.mask.background));
    const coverage = AutoMovieRenderSemanticMask.auditScene({
      scene: drawn.scene,
      design: binding.design,
      mask: binding.mask,
    });
    assert.deepEqual(coverage.unresolved, []);
    assert.equal(coverage.unaddressed, 0);
    const applied = AutoMovieRenderSemanticMask.apply({
      scene: drawn.scene,
      design: binding.design,
      mask: binding.mask,
    });
    try {
      assert.equal(applied.painted, 2);
      assert.equal(applied.unaddressed, 0);
      assert.deepEqual(applied.unresolved, []);
    } finally {
      applied.restore();
    }
  } finally {
    drawn.dispose?.();
  }
});
