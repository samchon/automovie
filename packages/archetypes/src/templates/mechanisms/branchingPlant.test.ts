import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeBar } from "../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBeam } from "../../primitives/media/AutoMovieArchetypeBeam";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBranchingPlant } from "./AutoMovieArchetypeBranchingPlant";

const TRUNK: AutoMovieArchetypeBeam.IInput = {
  matter: { material: "wood", color: "#6b4f2a", roughness: 0.8 },
  length: 3,
  radius: 0.12,
  tip: 0.04,
  stiffness: 1.2e10,
  density: 600,
  leaves: 2,
  drag: 1.1,
  damping: 0.12,
};

function branchLeaf() {
  return AutoMovieArchetypeBar.straight({
    length: 1,
    radius: 0.03,
    matter: {
      material: "wood",
      color: "#6b4f2a",
      roughness: 0.8,
      weight: { type: "measured", kg: 4 },
    },
  });
}

test("branching plant composes a tapered trunk, a rooted branch course and a crown", () => {
  const part = AutoMovieArchetypeBranchingPlant.part({
    base: "trunk",
    trunk: TRUNK,
    branches: {
      part: branchLeaf(),
      course: {
        shape: { type: "circle" },
        count: 3,
      },
      at: AutoMovieArchetypePart.ref("trunk", "base"),
      load: {
        site: "root",
        frame: { type: "turns", xyz: [0, 1, 0], turns: [] },
        rupture: 5e7,
        root: [0, 0, 0],
      },
    },
    crown: {
      element: { type: "box", width: 0.1, height: 0.02, depth: 0.05 },
      matter: {
        material: "wood",
        color: "#3f7d3a",
        roughness: 0.8,
        weight: { type: "drawing" },
      },
      rule: {
        seed: 7,
        place: {
          type: "rosette",
          at: { part: null },
          count: 5,
          divergence: 72,
          radius: { inner: 0.2, outer: 0.6 },
          pitch: { inner: 20, outer: 60 },
        },
      },
    },
  });
  assert.ok(part.uses.branches);
  assert.ok(part.uses.crown);
  assert.equal(part.uses.trunk.part.type, "leaf");
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.deepEqual(result.errors, []);
    assert.ok(result.weight && result.weight.mass > 0);
    assert.ok(result.bounds);
  } finally {
    compiler.close();
  }
});

test("branching plant keeps invalid branch course and trunk inputs unchanged", () => {
  const part = AutoMovieArchetypeBranchingPlant.part({
    base: "trunk",
    trunk: { ...TRUNK, length: -1 },
    branches: {
      part: branchLeaf(),
      course: { shape: { type: "circle" }, count: 0 },
      at: AutoMovieArchetypePart.ref("trunk", "base"),
      load: {
        site: "root",
        frame: { type: "turns", xyz: [0, 1, 0], turns: [] },
        rupture: -5,
        root: [0, 0, 0],
      },
    },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.ok(result.errors.length > 0);
  } finally {
    compiler.close();
  }
});

test("branching plant preserves a base colliding with the crown occurrence as a conflict variant", () => {
  const part = AutoMovieArchetypeBranchingPlant.part({
    base: "crown",
    trunk: TRUNK,
    crown: {
      element: { type: "box", width: 0.1, height: 0.02, depth: 0.05 },
      matter: {
        material: "wood",
        color: "#3f7d3a",
        roughness: 0.8,
        weight: { type: "drawing" },
      },
      rule: {
        seed: 7,
        place: {
          type: "rosette",
          at: { part: null },
          count: 5,
          divergence: 72,
          radius: { inner: 0.2, outer: 0.6 },
          pitch: { inner: 20, outer: 60 },
        },
      },
    },
  });
  assert.ok(part.uses.crown);
  assert.ok(
    part.variants?.some(
      (variant) => Array.isArray(variant.when) && variant.when.length === 0 && variant.uses?.crown,
    ),
  );
});
