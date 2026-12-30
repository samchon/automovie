import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeFieldHockeyStick as FieldHockeyStick } from "./AutoMovieArchetypeFieldHockeyStick";

test("The blade and wrapped handle meet the specified shaft", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = FieldHockeyStick.part({
      length: 1, head: 0.12, toeLength: 0.12, width: 0.044, depth: 0.024,
      edge: 0.013, ridge: 0.026, handleDiameter: 0.032, gripLength: 0.29,
      massKg: 0.55,
      colors: { stick: "#125368", grip: "#235391" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.55, "whole mass");
    for (const [member, color] of [
      ["stick/head", "#125368"],
      ["stick/toe", "#125368"],
      ["stick/heel", "#125368"],
      ["stick/shaft", "#125368"],
      ["stick/handle", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPart(part, (reader) => {
      reader.stands("blade", [-0.038, 0.022, 0]);
      reader.stands("grip", [0, 0.56, -0.016]);
    });
    readPartPieces(part, (piece) => {
      assertNear(piece("handle").y.low, 0.71, "handle y low");
      assertNear(piece("handle").y.high, 1, "handle y high");
      assertNear(piece("handle").x.size, 0.032, "handle x size");
    });
    readPartPieces(part, (_, points) => {
      const vertices = points("shaft");
      for (const [x, y, z] of [
        [0.013, 0.12, -0.024],
        [0.022, 0.12, -0.013],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "high");
  } finally {
    compiler.close();
  }
});
