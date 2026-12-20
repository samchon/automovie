import assert from "node:assert/strict";

import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieDressing,
  IAutoMovieGarmentCut,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { test } from "vitest";

import { admitDressingLayers } from "./admitDressingLayers";
import { placeDressingLayers } from "./placeDressingLayers";

const surface: IAutoMovieModelProducts["wearer"] = {
  positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], joints: {},
};
const layer: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer> = {
  id: "patch", garment: { type: "reference", target: "garment", id: "cut" },
  fabric: { id: "synthetic", density: 1, thickness: 0.01, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0 },
  at: { x: 0, y: 0, z: 1 }, clearance: 0.01, stretch: 0,
};
const cut: IAutoMovieGarmentCut = {
  name: "patch", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
  density: 1, holds: [],
  placements: { panel: {
    pivot: { x: 0, y: 0 }, translation: { x: 0, y: 0, z: 0 }, turn: { y: 0, z: 0 },
  } },
  topology: {
    flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    panels: ["panel", "panel", "panel"], particles: [0, 1, 2], indices: [0, 1, 2],
    masses: [1 / 6, 1 / 6, 1 / 6], seams: [], rims: [],
  },
};

test("flat charts keep their material points and cannot overlap another layer", (): void => {
  const result: ReturnType<typeof placeDressingLayers> = placeDressingLayers(surface, [layer], [cut], {});
  assert.ok(result.success);
  assert.deepEqual(result.value[0]!.surface.mesh.positions, [0, 0, 1, 1, 0, 1, 0, 1, 1]);
  const overlap: ReturnType<typeof placeDressingLayers> = placeDressingLayers(
    surface, [layer, { ...layer, id: "outer" }], [cut, cut], {},
  );
  assert.ok(!overlap.success);
  assert.equal(overlap.errors[0]!.kind, "uncertain");
});

test("cloth support admission reports independent errors by layer", (): void => {
  const errors: ReturnType<typeof admitDressingLayers> = admitDressingLayers([
    { ...layer, clearance: 0, stretch: -1 }, { ...layer, color: "bad" },
  ]);
  assert.deepEqual(errors[0]!.segments, ["layers", 0, "clearance"]);
  assert.deepEqual(errors[1]!.segments, ["layers", 0, "stretch"]);
  assert.equal(errors[2]!.kind, "duplicate");
  assert.deepEqual(errors[3]!.segments, ["layers", 1, "color"]);
});
