import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBarbell } from "./AutoMovieArchetypeBarbell";

test("The right sleeve spins independently while the shaft carries both hands", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeBarbell.part({
      hand: 0.135, diameter: 0.03, shaftKg: 8.2,
      massKg: 21,
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 21, "whole mass");
    const leftGrip = product.sites!.find(({ id }) => id === "leftGrip");
    assert.ok(leftGrip?.surface?.type === "line");
    assert.equal(leftGrip.surface.points.length, 2);
    assertNear(leftGrip.surface.points[1]!.x - leftGrip.surface.points[0]!.x, 0.135, "leftGrip length");
    assertNear(leftGrip.surface.radius, 0.015, "leftGrip radius");
    assert.deepEqual(leftGrip.holds, { turnX: { type: "open" } });
    const rightGrip = product.sites!.find(({ id }) => id === "rightGrip");
    assert.ok(rightGrip?.surface?.type === "line");
    assert.equal(rightGrip.surface.points.length, 2);
    assertNear(rightGrip.surface.points[1]!.x - rightGrip.surface.points[0]!.x, 0.135, "rightGrip length");
    assertNear(rightGrip.surface.radius, 0.015, "rightGrip radius");
    assert.deepEqual(rightGrip.holds, { turnX: { type: "open" } });
    readPart(part, (reader) => {
      const turned = reader.port("rightSleeveMount", { spinRight: 90 });
      assertTriple(turned.along, [0, 1, 0], "quarter turn on the right");
      assertTriple(turned.at, reader.port("rightSleeveMount").at, "fixed sleeve axis");
      assert.deepEqual(reader.port("leftSleeveMount", { spinRight: 90 }), reader.port("leftSleeveMount"));
    });
    const shaft = Object.entries(product.masses!).find(([id]) => id.includes("shaft"));
    assertNear(shaft![1], 8.2, "shaft mass");
    for (const side of ["leftSleeve", "rightSleeve"]) {
      const kg = Object.entries(product.masses!).filter(([id]) => id.includes(side))
        .reduce((sum, [, mass]) => sum + mass, 0);
      assertNear(kg, 6.4, side);
    }
  } finally {
    compiler.close();
  }
});
