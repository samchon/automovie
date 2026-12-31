import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCricketBat } from "./AutoMovieArchetypeCricketBat";

test("The willow has a bowed striking face and a raised spine at the swell", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeCricketBat.part({
      length: 0.94, head: 0.46, width: 0.104, depth: 0.064, edge: 0.038,
      ridge: 0.016, handleDiameter: 0.034, swell: 0.23, toeDepth: 0.032,
      shoulder: 0.04, shoulderDepth: 0.036, camber: 0.003, crown: 0.05, bow: 0.01,
      massKg: 1.2,
      colors: { blade: "#125368", handle: "#235391" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 1.2, "whole mass");
    for (const [member, color] of [
      ["blade", "#125368"],
      ["handle", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPartPieces(part, (piece) => {
      assertNear(piece("handle").x.size, 0.034, "handle x size");
      assertNear(piece("handle").y.low, 0.46, "handle y low");
      assertNear(piece("handle").y.high, 0.94, "handle y high");
    });
    readPartPieces(part, (_, points) => {
      const vertices = points("blade");
      for (const [x, y, z] of [
        [0.008, 0, -0.014],
        [0.025, 0.23, 0.008],
        [0.008, 0.23, -0.056],
        [0.052, 0.23, -0.033],
        [0.052, 0.42, 0.015],
        [0.008, 0.42, -0.018],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "high");
  } finally {
    compiler.close();
  }
});
