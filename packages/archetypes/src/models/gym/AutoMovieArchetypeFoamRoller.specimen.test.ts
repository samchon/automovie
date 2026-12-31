import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeFoamRoller } from "./AutoMovieArchetypeFoamRoller";

test("A roller gives both hands half the roll and a flat top contact patch", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeFoamRoller.part({
      length: 0.5, diameter: 0.16,
      massKg: 0.52,
      color: "#125368",
      material: "rubber",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.52, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "rubber"));
    const painted = Object.entries(product.looks!).filter(([id]) => id.includes("roller/roller"));
    assert.ok(painted.length > 0);
    for (const [id, look] of painted) assert.equal(look.color, "#125368", id);
    const leftGrip = product.sites!.find(({ id }) => id === "leftGrip");
    assert.ok(leftGrip?.surface?.type === "line");
    assert.equal(leftGrip.surface.points.length, 2);
    assertNear(leftGrip.surface.points[1]!.x - leftGrip.surface.points[0]!.x, 0.25, "leftGrip length");
    assertNear(leftGrip.surface.radius, 0.08, "leftGrip radius");
    assert.deepEqual(leftGrip.holds, { turnX: { type: "open" } });
    const rightGrip = product.sites!.find(({ id }) => id === "rightGrip");
    assert.ok(rightGrip?.surface?.type === "line");
    assert.equal(rightGrip.surface.points.length, 2);
    assertNear(rightGrip.surface.points[1]!.x - rightGrip.surface.points[0]!.x, 0.25, "rightGrip length");
    assertNear(rightGrip.surface.radius, 0.08, "rightGrip radius");
    assert.deepEqual(rightGrip.holds, { turnX: { type: "open" } });
    const top = product.sites!.find(({ id }) => id === "top")?.surface;
    assert.ok(top?.type === "patch");
    assert.equal(top.outline.length, 4);
    for (const { x, z } of top.outline) {
      assertNear(Math.abs(x), 0.25, "top half width");
      assertNear(Math.abs(z), 0.04, "top half depth");
    }
    const pairs = product.symmetries!.flatMap(({ parts }) => parts);
    assert.ok(pairs.some(({ from, to }) => from === "leftGrip" && to === "rightGrip"));
    assert.ok(pairs.some(({ from, to }) => from === "rightGrip" && to === "leftGrip"));
  } finally {
    compiler.close();
  }
});
