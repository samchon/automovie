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
  assert.deepEqual(meshes.lacks, []);
  const flat = meshDelivery(meshes, { base: ["patch", "garment", "patch"], frame: "frame", mesh: "panel" });

  const { resources } = flat;
  assert.equal(resources.length, 2);
  assert.deepEqual(resources[0]?.path, ["patch", "garment", "patch", "panel", "front"]);
  assert.deepEqual(resources[0]?.value, [-0.125, -0.125, 0, 1.5, -0.125, 0, -0.125, 1.5, 0]);
  assert.deepEqual(resources[1]?.value, [0, 1, 2]);
  // A panel without an outline and an outline without an area leave the other panels standing.
  const [outline] = cut.outlines;
  // An opening or a dart inside the panel is drawn as a hole.
  const [open] = garmentMeshes({ ...cut, outlines: [{ ...outline!, holes: [[{ x: 0.2, y: 0.2 }, { x: 0.2, y: 0.4 }, { x: 0.4, y: 0.2 }]] }] }).meshes;
  const { positions } = open!.mesh;
  const indices = open!.mesh.indices!;
  let area: number = 0;
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => 3 * indices[i + k]!) as [number, number, number];
    area += ((positions[b]! - positions[a]!) * (positions[c + 1]! - positions[a + 1]!) -
      (positions[b + 1]! - positions[a + 1]!) * (positions[c]! - positions[a]!)) / 2;
  }
  assert.ok(Math.abs(area - (outline!.cutArea - 0.02)) < 1e-12);
  // An outline that crosses itself is drawn in its two parts.
  const crossed = garmentMeshes({ ...cut, outlines: [{ ...outline!, points: [{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 2, y: 0 }, { x: 0, y: 2 }] }] });
  assert.equal(crossed.meshes[0]!.mesh.indices!.length, 6);
  assert.equal(crossed.lacks.length, 1);
  assert.match(crossed.lacks[0]!, /front outer ring crosses itself between edge 0 and edge 2/u);
  const torn = garmentMeshes({ ...cut, pattern: { panels: [cut.pattern.panels[0]!, { ...cut.pattern.panels[0]!, id: "back" }, { ...cut.pattern.panels[0]!, id: "cuff" }] },
    outlines: [outline!, { ...outline!, panel: "back", points: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }] }] });
  assert.deepEqual(torn.meshes, meshes.meshes);
  assert.equal(torn.lacks.length, 2);
  assert.match(torn.lacks[0]!, /"cuff"/u);
  assert.match(torn.lacks[1]!, /"back"/u);
});
