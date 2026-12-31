import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeKettlebell } from "./AutoMovieArchetypeKettlebell";

test("The handle, horns and foot fit a bell with a stated window", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeKettlebell.part({
      height: 0.31, diameter: 0.2, handleDiameter: 0.04, window: 0.12, base: 0.14,
      massKg: 18,
      colors: { body: "#125368", handle: "#235391" },
      material: "iron",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 18, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "iron"));
    for (const [member, color] of [
      ["bell/body", "#125368"],
      ["bell/foot", "#125368"],
      ["bell/handle", "#235391"],
      ["leftHorn", "#235391"],
      ["rightHorn", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    const grip = product.sites!.find(({ id }) => id === "grip");
    assert.ok(grip?.surface?.type === "line");
    assert.equal(grip.surface.points.length, 2);
    assertNear(grip.surface.points[1]!.x - grip.surface.points[0]!.x, 0.12, "grip length");
    assertNear(grip.surface.radius, 0.02, "grip radius");
    assert.deepEqual(grip.holds, { turnX: { type: "open" } });
    const leftGrip = product.sites!.find(({ id }) => id === "leftGrip");
    assert.ok(leftGrip?.surface?.type === "line");
    assert.equal(leftGrip.surface.points.length, 2);
    assertNear(leftGrip.surface.points[1]!.x - leftGrip.surface.points[0]!.x, 0.06, "leftGrip length");
    assertNear(leftGrip.surface.radius, 0.02, "leftGrip radius");
    assert.deepEqual(leftGrip.holds, { turnX: { type: "open" } });
    const rightGrip = product.sites!.find(({ id }) => id === "rightGrip");
    assert.ok(rightGrip?.surface?.type === "line");
    assert.equal(rightGrip.surface.points.length, 2);
    assertNear(rightGrip.surface.points[1]!.x - rightGrip.surface.points[0]!.x, 0.06, "rightGrip length");
    assertNear(rightGrip.surface.radius, 0.02, "rightGrip radius");
    assert.deepEqual(rightGrip.holds, { turnX: { type: "open" } });
    const leftHornGrip = product.sites!.find(({ id }) => id === "leftHornGrip");
    assert.ok(leftHornGrip?.surface?.type === "line");
    assert.equal(leftHornGrip.surface.points.length, 2);
    assertNear(leftHornGrip.surface.points[1]!.x - leftHornGrip.surface.points[0]!.x, 0.11, "leftHornGrip length");
    assertNear(leftHornGrip.surface.radius, 0.02, "leftHornGrip radius");
    const rightHornGrip = product.sites!.find(({ id }) => id === "rightHornGrip");
    assert.ok(rightHornGrip?.surface?.type === "line");
    assert.equal(rightHornGrip.surface.points.length, 2);
    assertNear(rightHornGrip.surface.points[1]!.x - rightHornGrip.surface.points[0]!.x, 0.11, "rightHornGrip length");
    assertNear(rightHornGrip.surface.radius, 0.02, "rightHornGrip radius");
    readPartPieces(part, (piece) => {
      assertNear(piece("foot").x.size, 0.14, "foot x size");
      assertNear(piece("foot").z.size, 0.14, "foot z size");
    });
    const impossible = readPartProducts(compiler, AutoMovieArchetypeKettlebell.part({
      diameter: 0.2, handleDiameter: 0.04, window: 0.18,
    }));
    assert.ok(impossible.errors.some(({ reason }) => /offset|distance|perpendicular|radius|real|reach/i.test(reason)));
  } finally {
    compiler.close();
  }
});
