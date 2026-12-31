import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSleeve } from "../gym/AutoMovieArchetypeSleeve";
import { AutoMovieArchetypeCurlBar } from "./AutoMovieArchetypeCurlBar";

test("A bent aluminium frame leaves equal mass for its two turning sleeves", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeCurlBar.part({
      diameter: 0.026, sleeve: 0.05, frameKg: 4.8, inner: 0.12, outer: 0.12, camber: 0.05,
      massKg: 14.4,
      colors: { bar: "#125368", sleeves: "#235391" },
      material: "aluminium",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 14.4, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "aluminium"));
    for (const [member, color] of [
      ["rods/middle", "#125368"],
      ["leftSleeve", "#235391"],
      ["rightSleeve", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    const leftInnerGrip = product.sites!.find(({ id }) => id === "leftInnerGrip");
    assert.ok(leftInnerGrip?.surface?.type === "line");
    assert.equal(leftInnerGrip.surface.points.length, 2);
    assertNear(leftInnerGrip.surface.points[1]!.x - leftInnerGrip.surface.points[0]!.x, 0.13, "leftInnerGrip length");
    assertNear(leftInnerGrip.surface.radius, 0.013, "leftInnerGrip radius");
    assert.deepEqual(leftInnerGrip.holds, { turnX: { type: "open" } });
    const rightOuterGrip = product.sites!.find(({ id }) => id === "rightOuterGrip");
    assert.ok(rightOuterGrip?.surface?.type === "line");
    assert.equal(rightOuterGrip.surface.points.length, 2);
    assertNear(rightOuterGrip.surface.points[1]!.x - rightOuterGrip.surface.points[0]!.x, 0.13, "rightOuterGrip length");
    assertNear(rightOuterGrip.surface.radius, 0.013, "rightOuterGrip radius");
    assert.deepEqual(rightOuterGrip.holds, { turnX: { type: "open" } });
    readPart(part, (reader) => {
      const turned = reader.port("rightSleeveMount", { spinRight: 90 });
      assertTriple(turned.along, [0, 1, 0], "quarter turn on the right");
      assertTriple(turned.at, reader.port("rightSleeveMount").at, "fixed sleeve axis");
      assert.deepEqual(reader.port("leftSleeveMount", { spinRight: 90 }), reader.port("leftSleeveMount"));
    });
    const frame = Object.entries(product.masses!).filter(([id]) => id.includes("frame"));
    assertNear(frame.reduce((sum, [, mass]) => sum + mass, 0), 4.8, "frame mass");
    readPartPieces(part, (piece) => assertNear(piece("rightSleeve").z.size, 0.05, "sleeve diameter"));
    const plate = AutoMovieArchetypeSleeve.plate({ outerDiameter: 0.4, boreDiameter: 0.047, thickness: 0.05, kg: 10 });
    refusePart(AutoMovieArchetypeCurlBar.part({ sleeve: 0.05, rightPlates: [{ key: "tight", part: plate }] }), /clearance/i);
  } finally {
    compiler.close();
  }
});
