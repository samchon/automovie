import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeDumbbell } from "./AutoMovieArchetypeDumbbell";

test("The handle turns between two aluminium heads and consumes part of their mass", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeDumbbell.part({
      handle: 0.15, diameter: 0.034, headDiameter: 0.14, headWidth: 0.065,
      massKg: 9.5,
      colors: { handle: "#125368", heads: "#235391" },
      material: "aluminium",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 9.5, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "aluminium"));
    for (const [member, color] of [
      ["dumbbell/handle", "#125368"],
      ["leftHead", "#235391"],
      ["rightHead", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    const grip = product.sites!.find(({ id }) => id === "grip");
    assert.ok(grip?.surface?.type === "line");
    assert.equal(grip.surface.points.length, 2);
    assertNear(grip.surface.points[1]!.x - grip.surface.points[0]!.x, 0.15, "grip length");
    assertNear(grip.surface.radius, 0.017, "grip radius");
    assert.deepEqual(grip.holds, { turnX: { type: "open" } });
    assert.ok(Object.entries(product.solids!).some(([name, pieces]) =>
      name.includes("leftHead") && pieces.some(({ material }) => material === "aluminium"),
    ));
    assert.ok(Object.entries(product.solids!).some(([name, pieces]) =>
      name.includes("rightHead") && pieces.some(({ material }) => material === "aluminium"),
    ));
    assert.ok(Object.entries(product.solids!).some(([name, pieces]) =>
      name.includes("handle") && pieces.some(({ material }) => material === "steel"),
    ));
    // The handle is a solid 150 mm steel cylinder, at 7850 kg per cubic metre.
    const handleKg = Math.PI * 0.017 ** 2 * 0.15 * 7850;
    const headKg = (9.5 - handleKg) / 2;
    for (const [member, expected] of [
      ["handle", handleKg], ["leftHead", headKg], ["rightHead", headKg],
    ] as const) {
      const mass = Object.entries(product.masses!)
        .filter(([id]) => id.includes(member))
        .reduce((total, [, kg]) => total + kg, 0);
      assertNear(mass, expected, member + " mass");
    }
    readPartPieces(part, (piece) => {
      for (const name of ["leftHead", "rightHead"]) {
        const head = piece(name);
        assertNear(head.x.size, 0.065, name + " width");
        assertNear(head.y.size, 0.14, name + " diameter");
        assertNear(head.z.size, 0.14, name + " depth");
      }
    });
    const light = readPartProducts(compiler, AutoMovieArchetypeDumbbell.part({
      handle: 0.15, diameter: 0.034, massKg: 0.2,
    }));
    assert.ok(light.errors.some(({ reason }) => /mass|weight|kilogram|kg/i.test(reason)));
  } finally {
    compiler.close();
  }
});
