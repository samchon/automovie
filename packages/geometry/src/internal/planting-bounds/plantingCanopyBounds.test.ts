import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieMesh,
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingOrganPlace,
} from "@automovie/interface";

import { plantingCanopyBounds } from "./plantingCanopyBounds";

const trunk: IAutoMoviePlantingBranch = {
  id: "trunk",
  parent: null,
  level: 0,
  start: { x: 0, y: 0, z: 0 },
  end: { x: 0, y: 2, z: 0 },
  radiusStart: 0.1,
  radiusEnd: 0.05,
  pruned: false,
};

test("bounds nothing for an empty plant", () => {
  assert.equal(plantingCanopyBounds([], []), null);
  assert.equal(plantingCanopyBounds([], [{ places: [] }]), null);
});

test("widens a vertical stem by its larger end radius across the axis only", () => {
  // u = (0, 1, 0): the support is r on x and z and 0 along y.
  assert.deepEqual(plantingCanopyBounds([trunk], []), {
    min: { x: -0.1, y: 0, z: -0.1 },
    max: { x: 0.1, y: 2, z: 0.1 },
  });
});

test("encloses an upright folded leaf, its midrib and its raised edges", () => {
  const leaf: IAutoMoviePlantingOrganPlace = {
    id: "trunk:leaf#0",
    branch: "trunk",
    translation: { x: 1, y: 1, z: 1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 2, y: 4, z: 9 },
  };
  assert.deepEqual(plantingCanopyBounds([], [{ places: [leaf] }]), {
    min: { x: 0, y: -1, z: 1 },
    max: { x: 2, y: 3, z: 10 },
  });
});

test("encloses the leaf that is given, at any turn", () => {
  // A leaf that is long, off its axis and nowhere near the stock blade.
  const positions: number[] = [0, -0.5, 0, 3, 2.5, -1, -0.25, 4, 0.5];
  const half: number = Math.SQRT1_2;
  const leaf: IAutoMoviePlantingOrganPlace = {
    id: "trunk:leaf#0",
    branch: "trunk",
    translation: { x: 1, y: 1, z: 1 },
    // A quarter turn about +Z takes x to y and y to -x.
    rotation: { x: 0, y: 0, z: half, w: half },
    scale: { x: 2, y: 1, z: 4 },
  };
  const mesh: IAutoMovieMesh = { positions, normals: null, uvs: null, indices: null, skin: null };
  const bounds = plantingCanopyBounds([], [{ mesh, places: [leaf] }])!;
  const expected = { min: { x: -3, y: 0.5, z: -3 }, max: { x: 1.5, y: 7, z: 3 } };
  for (const side of ["min", "max"] as const)
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(Math.abs(bounds[side][axis] - expected[side][axis]) < 1e-14, `${side}.${axis}`);
});

test("treats a zero-length stem as vertical", () => {
  const stub: IAutoMoviePlantingBranch = {
    ...trunk,
    end: trunk.start,
    radiusStart: 0.2,
    radiusEnd: 0.2,
  };
  assert.deepEqual(plantingCanopyBounds([stub], []), {
    min: { x: -0.2, y: 0, z: -0.2 },
    max: { x: 0.2, y: 0, z: 0.2 },
  });
});
