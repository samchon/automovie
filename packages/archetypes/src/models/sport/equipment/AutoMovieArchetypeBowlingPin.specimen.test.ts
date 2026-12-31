import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBowlingPin } from "./AutoMovieArchetypeBowlingPin";

test("The measured pin narrows between its belly and its head", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeBowlingPin.part({
      height: 0.39, baseDiameter: 0.052, bellyDiameter: 0.124, bellyHeight: 0.12,
      neckDiameter: 0.048, neckHeight: 0.25, headDiameter: 0.066,
      massKg: 1.55,
      colors: { body: "#125368", bands: "#235391" },
      material: "plastic",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 1.55, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "plastic"));
    for (const [member, color] of [
      ["foot", "#125368"],
      ["neck", "#125368"],
      ["head", "#125368"],
      ["crown", "#125368"],
      ["lowerBand", "#235391"],
      ["upperBand", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPart(part, (reader) => {
      reader.stands("grip", [0, 0.12, 0]);
    });
    readPartPieces(part, (piece) => {
      assertNear(piece("crown").y.high, 0.39, "crown y high");
      assertNear(piece("crown").x.size, 0.066, "crown x size");
    });
    readPartPieces(part, (_, points) => {
      const vertices = points("pin");
      for (const [x, y, z] of [
        [0.026, 0, 0],
        [0.062, 0.12, 0],
        [0.024, 0.25, 0],
        [0.033, 0.357, 0],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "low");
  } finally {
    compiler.close();
  }
});
