import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsRigMaking } from "./AutoMovieKinematicsRigMaking";

test("an unsewn garment reports its missing density and an empty dressing keeps its root", () => {
  const garment = AutoMovieKinematicsRigMaking.garment("panel", {
    name: "panel", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
    overlays: [], folds: [], density: null, topology: null, holds: [], sites: [], placements: {},
  });
  assert.equal(garment.success, false);
  if (!garment.success) assert.deepEqual(garment.errors[0]!.segments, ["density"]);
  const dressing = acceptStaged(AutoMovieKinematicsRigMaking.dressing("outfit", []));
  assert.deepEqual(dressing.links.map(({ id }) => id), ["root"]);
  assert.equal(dressing.loose, undefined);
});

test("layer names cannot collide with a generated sheet name or change an earlier lining", () => {
  const flat = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
  const edges = flat.map((point, i) => ({
    id: String(i), points: [point, flat[(i + 1) % 3]!], allowance: 0,
  }));
  const fabric = {
    id: "cloth", density: 0.3, thickness: 0.001, friction: 0.4,
    warp: 100, weft: 100, shear: 40, bending: 0.001, damping: 0.01,
  };
  const layer = (id: string, i: number): IAutoMovieModelProducts.ILayer => ({
    id, origin: { x: 0, y: 0, z: i * 0.01 }, stance: [],
    support: { fabric, clearance: 0.001, stretch: 0.01 },
    cut: {
      name: id, pattern: { panels: [{ id: "panel", grain: { x: 0, y: 1 }, edges }] },
      outlines: [], solution: {}, seams: [], closures: [], overlays: [], folds: [],
      density: fabric.density, fabric, holds: [], sites: [], placements: {},
      topology: {
        flat, panels: flat.map(() => "panel"), particles: [0, 1, 2], indices: [0, 1, 2],
        masses: [0.05, 0.05, 0.05], seams: [], rims: [],
      },
    },
    surface: {
      domain: id, step: 0, bounds: null, mesh: {
        positions: flat.flatMap(({ x, y }) => [x, y, i * 0.01]), indices: [0, 1, 2],
        normals: null, uvs: null, skin: null,
      },
    },
  });
  const layers = ["root#loose", "root", "outer"].map(layer);
  const garment = acceptStaged(AutoMovieKinematicsRigMaking.garment("panel", layers[0]!.cut));
  assert.equal(garment.loose?.length, 1);
  const sheets = acceptStaged(AutoMovieKinematicsRigMaking.dressing("outfit", layers)).loose!;
  const names = ["root#loose", "root#loose#loose", "outer"];
  assert.deepEqual(sheets.map(({ id }) => id), names);
  for (const [i, sheet] of sheets.entries()) {
    assert.equal(sheet.type, "sheet");
    assert.deepEqual(sheet.over ?? [], names.slice(0, i));
  }
});
