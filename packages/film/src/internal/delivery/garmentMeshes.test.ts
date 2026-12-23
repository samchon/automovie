import type { IAutoMovieGarmentCut } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { garmentMeshes } from "./garmentMeshes";
import { meshDelivery } from "./meshDelivery";

test("exports the flat cut with allowances in panel space and preserves panel identity", (): void => {
  const loop = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
  const cut: IAutoMovieGarmentCut = {
    name: "patch", solution: {}, closures: [], seams: [], density: null, topology: null, holds: [], sites: [],
    folds: [], overlays: [], placements: {},
    pattern: { panels: [{ id: "front", grain: { x: 0, y: 1 },
      edges: [{ id: "seam", points: [...loop, loop[0]!], allowance: 0.125 }] }] },
    outlines: [{ panel: "front", points: [{ x: -0.125, y: -0.125 }, { x: 1.5, y: -0.125 }, { x: -0.125, y: 1.5 }],
      grossArea: 0.5, cutArea: 1.625 ** 2 / 2 }],
  };
  const meshes = garmentMeshes(cut);
  assert.ok(meshes);
  const flat = meshDelivery(meshes, { base: ["patch", "garment", "patch"], frame: "frame", mesh: "panel" });
  assert.ok(typeof flat === "object");
  const { resources } = flat;
  assert.equal(resources.length, 2);
  assert.deepEqual(resources[0]?.path, ["patch", "garment", "patch", "panel", "front"]);
  assert.deepEqual(resources[0]?.value, [-0.125, -0.125, 0, 1.5, -0.125, 0, -0.125, 1.5, 0]);
  assert.deepEqual(resources[1]?.value, [0, 1, 2]);
  assert.equal(garmentMeshes({ ...cut, outlines: [{ ...cut.outlines[0]!, panel: "other" }] }), null);
});
