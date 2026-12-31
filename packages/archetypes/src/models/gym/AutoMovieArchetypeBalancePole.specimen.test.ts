import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBalancePole } from "./AutoMovieArchetypeBalancePole";

test("The pole exposes mirrored hands that turn freely about the rod", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeBalancePole.part({
      length: 5.4, grip: 0.68, hand: 0.14, diameter: 0.036,
      massKg: 7.3,
      color: "#125368",
      material: "aluminium",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 7.3, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "aluminium"));
    const painted = Object.entries(product.looks!).filter(([id]) => id.includes("pole/pole"));
    assert.ok(painted.length > 0);
    for (const [id, look] of painted) assert.equal(look.color, "#125368", id);
    const leftGrip = product.sites!.find(({ id }) => id === "leftGrip");
    assert.ok(leftGrip?.surface?.type === "line");
    assert.equal(leftGrip.surface.points.length, 2);
    assertNear(leftGrip.surface.points[1]!.x - leftGrip.surface.points[0]!.x, 0.14, "leftGrip length");
    assertNear(leftGrip.surface.radius, 0.018, "leftGrip radius");
    assert.deepEqual(leftGrip.holds, { turnX: { type: "open" } });
    const rightGrip = product.sites!.find(({ id }) => id === "rightGrip");
    assert.ok(rightGrip?.surface?.type === "line");
    assert.equal(rightGrip.surface.points.length, 2);
    assertNear(rightGrip.surface.points[1]!.x - rightGrip.surface.points[0]!.x, 0.14, "rightGrip length");
    assertNear(rightGrip.surface.radius, 0.018, "rightGrip radius");
    assert.deepEqual(rightGrip.holds, { turnX: { type: "open" } });
    readPart(part, (reader) => {
      reader.stands("leftGrip", [0.34, 0, 0]);
      reader.stands("rightGrip", [-0.34, 0, 0]);
    });
    const pairs = product.symmetries!.flatMap(({ parts }) => parts);
    assert.ok(pairs.some(({ from, to }) => from === "leftGrip" && to === "rightGrip"));
    assert.ok(pairs.some(({ from, to }) => from === "rightGrip" && to === "leftGrip"));
  } finally {
    compiler.close();
  }
});
