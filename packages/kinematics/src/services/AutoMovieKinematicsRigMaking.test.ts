import type { IAutoMovieGarmentCut, IAutoMovieModelProducts } from "@automovie/interface";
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

test("dressing warns on fastened closures and folded sites, skips unsewn layers, and matches restore parity", () => {
  const flat = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
  const edges = flat.map((point, i) => ({
    id: String(i), points: [point, flat[(i + 1) % 3]!], allowance: 0,
  }));
  const fabric = {
    id: "cloth", density: 0.3, thickness: 0.001, friction: 0.4,
    warp: 100, weft: 100, shear: 40, bending: 0.001, damping: 0.01,
  };
  const makeLayer = (
    id: string,
    fastened: readonly string[],
    collapsed: boolean,
  ): IAutoMovieModelProducts.ILayer => ({
    id, origin: { x: 0, y: 0, z: 0 }, stance: [],
    support: { fabric, clearance: 0.001, stretch: 0.01, ...(fastened.length ? { fastened } : {}) },
    cut: {
      name: id, pattern: { panels: [{ id: "panel", grain: { x: 0, y: 1 }, edges }] },
      outlines: [], solution: {}, seams: [], closures: [], overlays: [], folds: [],
      density: fabric.density, fabric, holds: [], sites: [], placements: {},
      topology: {
        flat, panels: flat.map(() => "panel"), particles: [0, 1, 2], indices: [0, 1, 2],
        masses: [0.05, 0.05, 0.05], seams: [], rims: [],
        sites: [{ type: "face", id: "tag", side: "outer", normal: "y", particles: [0, 1, 2], weights: [1 / 3, 1 / 3, 1 / 3], along: [1, 0] }],
      },
    },
    surface: {
      domain: id, step: 0, bounds: null, mesh: {
        // Collapsing all three vertices to the origin folds the site's triangle to zero area.
        positions: collapsed ? [0, 0, 0, 0, 0, 0, 0, 0, 0] : [0, 0, 0, 1, 0, 0, 0, 1, 0],
        indices: [0, 1, 2], normals: null, uvs: null, skin: null,
      },
    },
  });
  const unsewn: IAutoMovieModelProducts.ILayer = {
    ...makeLayer("missing-density", [], false),
    cut: {
      name: "missing-density", pattern: { panels: [] }, outlines: [], solution: {},
      seams: [], closures: [], overlays: [], folds: [], density: null, topology: null,
      holds: [], sites: [], placements: {},
    },
  };
  const shutAndFolded = makeLayer("coat", ["zip"], true);
  const clean = makeLayer("lining", [], false);
  const result = AutoMovieKinematicsRigMaking.dressing("outfit", [clean, unsewn, shutAndFolded]);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(result.errors.length, 1);
    assert.deepEqual(result.errors[0]!.segments, ["layers", 1, "garment"]);
  }
  const warningText = (result.warnings ?? []).map((w) => w.reason).join("\n");
  assert.match(warningText, /closure that is shut/);
  assert.match(warningText, /folded to nothing/);
  assert.deepEqual(result.value.loose?.map(({ id }) => id), ["lining", "coat"]);
  assert.deepEqual((result.value.sites ?? []).map(({ id }) => id), ["lining/tag"]);
  // Edit and restore parity against a fresh call.
  const edited = acceptStaged(AutoMovieKinematicsRigMaking.dressing("outfit", [clean, makeLayer("coat", [], false)]));
  assert.equal((edited.sites ?? []).length, 2);
  const restored = AutoMovieKinematicsRigMaking.dressing("outfit", [clean, unsewn, shutAndFolded]);
  assert.deepEqual(restored, result);
});

test("garment reuses caller fabric, warns on folded sites and seam gaps, and matches restore parity", () => {
  const flat = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
  const edges = flat.map((point, i) => ({
    id: String(i), points: [point, flat[(i + 1) % 3]!], allowance: 0,
  }));
  const fabric = {
    id: "linen", density: 0.25, thickness: 0.001, friction: 0.4,
    warp: 100, weft: 100, shear: 40, bending: 0.001, damping: 0.01,
  };
  const cut: IAutoMovieGarmentCut = {
    name: "scarf",
    pattern: { panels: [{ id: "panel", grain: { x: 0, y: 1 }, edges }] },
    outlines: [], solution: {}, seams: [], closures: [], overlays: [], folds: [],
    density: fabric.density, fabric, holds: [], sites: [], placements: {},
    topology: {
      flat, panels: flat.map(() => "panel"), particles: [0, 1, 2], indices: [0, 1, 2],
      masses: [0.05, 0.05, 0.05], seams: [], rims: [],
      sites: [{ type: "face", id: "hem", side: "outer", normal: "y", particles: [0, 1, 2], weights: [1 / 3, 1 / 3, 1 / 3], along: [0, 0] }],
    },
  };
  // Caller-provided fabric skips AutoMoviePhysicsClothProperties.prepare (density property is only read for the null guard).
  let densityReads = 0;
  const guardedCut: IAutoMovieGarmentCut = {
    ...cut,
    get density(): number {
      ++densityReads;
      return fabric.density;
    },
  };
  const folded = AutoMovieKinematicsRigMaking.garment("scarf", guardedCut);
  assert.equal(folded.success, true);
  assert.equal(densityReads, 1);
  assert.ok((folded.warnings ?? []).some((w) => /folded to nothing/.test(w.reason)));
  assert.equal((folded.value?.sites ?? []).length, 0);

  // Two panels sewn on two mismatched-length seams create a seam gap > thickness and emit a missed warning.
  const twoFlat = [
    { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 },
    { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 },
  ];
  const backEdges = [
    { id: "0", points: [{ x: 0, y: 0 }, { x: 2, y: 0 }], allowance: 0 },
    { id: "1", points: [{ x: 2, y: 0 }, { x: 0, y: 1 }], allowance: 0 },
    { id: "2", points: [{ x: 0, y: 1 }, { x: 0, y: 0 }], allowance: 0 },
  ];
  const gappedCut: IAutoMovieGarmentCut = {
    ...cut,
    name: "joined",
    pattern: {
      panels: [
        { id: "front", grain: { x: 0, y: 1 }, edges },
        { id: "back", grain: { x: 0, y: 1 }, edges: backEdges },
      ],
    },
    topology: {
      flat: twoFlat,
      panels: ["front", "front", "front", "back", "back", "back"],
      particles: [0, 1, 2, 0, 1, 5],
      indices: [0, 1, 2, 3, 4, 5],
      masses: [0.05, 0.05, 0.05, 0.05, 0.05, 0.05],
      seams: [{ id: "side", a: [0, 1], b: [3, 4], notches: [null, null] }],
      rims: [],
      sites: [{ type: "face", id: "chest", side: "outer", normal: "y", particles: [0, 1, 2], weights: [1 / 3, 1 / 3, 1 / 3], along: [1, 0] }],
    },
  };
  const gapped = AutoMovieKinematicsRigMaking.garment("joined", gappedCut);
  assert.equal(gapped.success, true);
  assert.equal((gapped.value?.sites ?? []).length, 1);
  assert.ok((gapped.warnings ?? []).some((w) => w.kind === "missed" && w.segments[0] === "seams"));
  const restored = AutoMovieKinematicsRigMaking.garment("scarf", cut);
  assert.deepEqual(restored, folded);
});
