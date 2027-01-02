import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsRigMaking } from "./AutoMovieKinematicsRigMaking";

test("literal #contact sites retain their own published names across link edits and undo", () => {
  const published = ["x", "x#contact", "x#contact#contact", "other"];
  const resolve = (links: string[]) => AutoMovieKinematicsRigMaking.siteNames(links, published);
  const before = resolve(["x"]);
  assert.deepEqual([...before.values()], ["x#contact#contact#contact", ...published.slice(1)]);
  assert.deepEqual([...resolve([]).values()], published);
  assert.deepEqual(resolve(["x"]), before);
  assert.deepEqual([...AutoMovieKinematicsRigMaking.siteNames(["x"], [...published].reverse())].reverse(), [...before]);
});

test("garment and non-empty dressing cloth-physics builders report unsupported and emit no loose cloth", () => {
  const garment = AutoMovieKinematicsRigMaking.garment("panel", {
    name: "panel", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
    overlays: [], folds: [], density: null, topology: null, holds: [], sites: [], placements: {},
  });
  assert.equal(garment.success, false);
  if (!garment.success) assert.equal(garment.errors[0]?.kind, "unsupported");
  assert.equal(garment.value?.loose, undefined);

  const emptyDressing = acceptStaged(AutoMovieKinematicsRigMaking.dressing("outfit", []));
  assert.deepEqual(emptyDressing.links.map(({ id }) => id), ["root"]);
  assert.equal(emptyDressing.loose, undefined);

  const flat = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
  const edges = flat.map((point, i) => ({
    id: String(i), points: [point, flat[(i + 1) % 3]!], allowance: 0,
  }));
  const fabric = {
    id: "cloth", density: 0.3, thickness: 0.001, friction: 0.4,
    warp: 100, weft: 100, shear: 40, bending: 0.001, damping: 0.01,
  };
  const layer: IAutoMovieModelProducts.ILayer = {
    id: "coat", origin: { x: 0, y: 0, z: 0 }, stance: [],
    support: { fabric, clearance: 0.001, stretch: 0.01 },
    cut: {
      name: "coat", pattern: { panels: [{ id: "panel", grain: { x: 0, y: 1 }, edges }] },
      outlines: [], solution: {}, seams: [], closures: [], overlays: [], folds: [],
      density: fabric.density, fabric, holds: [], sites: [], placements: {},
      topology: { flat, panels: flat.map(() => "panel"), particles: [0, 1, 2], indices: [0, 1, 2], masses: [0.05, 0.05, 0.05], seams: [], rims: [] },
    },
    surface: {
      domain: "coat", step: 0, bounds: null,
      mesh: { positions: flat.flatMap(({ x, y }) => [x, y, 0]), indices: [0, 1, 2], normals: null, uvs: null, skin: null },
    },
  };
  const nonEmptyDressing = AutoMovieKinematicsRigMaking.dressing("outfit", [layer]);
  assert.equal(nonEmptyDressing.success, false);
  if (!nonEmptyDressing.success) assert.equal(nonEmptyDressing.errors[0]?.kind, "unsupported");
  assert.equal(nonEmptyDressing.value.loose, undefined);
});
