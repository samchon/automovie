import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSketch } from "../../core/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeHammerThrow } from "./AutoMovieArchetypeHammerThrow";

test("The wire reaches the brace below a measured hammer handle", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const drawing = AutoMovieArchetypeSketch.revolve([
      { x: 0, y: 0 }, { x: 0.015, y: 0.01 }, { x: 0, y: 0.02 },
    ]);
    const part = AutoMovieArchetypeHammerThrow.part({
      diameter: 0.12, length: 1.22, handleWidth: 0.12, handleDiameter: 0.014,
      handleDepth: 0.11, braceDiameter: 0.009, wireDiameter: 0.004, drawing,
      massKg: 7.4,
      colors: { head: "#125368", wire: "#235391", handle: "#345414" },
      material: "aluminium",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 7.4, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "aluminium"));
    for (const [member, color] of [
      ["hammer/head", "#125368"],
      ["hammer/wire", "#235391"],
      ["hammer/handle", "#345414"],
      ["leftBrace", "#345414"],
      ["rightBrace", "#345414"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPart(part, (reader) => {
      reader.stands("head", [0, 0.06, 0]);
      reader.stands("grip", [0, 1.227, 0]);
    });
    const grip = product.sites!.find(({ id }) => id === "grip");
    assert.ok(grip?.surface?.type === "line");
    assert.equal(grip.surface.points.length, 2);
    assertNear(grip.surface.points[1]!.x - grip.surface.points[0]!.x, 0.12, "grip length");
    assertNear(grip.surface.radius, 0.007, "grip radius");
    assert.deepEqual(grip.holds, { turnX: { type: "open" } });
    readPartPieces(part, (piece) => {
      assertNear(piece("wire").y.low, 0.12, "wire y low");
      assertNear(piece("wire").y.high, 1.11, "wire y high");
      assertNear(piece("wire").z.size, 0.004, "wire z size");
      assertNear(piece("leftBrace").z.size, 0.009, "leftBrace z size");
      assertNear(piece("head").y.size, 0.12, "head y size");
    });
    readPartPieces(part, (_, points) => {
      const vertices = points("head");
      for (const [x, y, z] of [
        [0.015, 0.07, 0],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "high");
  } finally {
    compiler.close();
  }
});
