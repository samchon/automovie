import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSketch } from "../../core/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeDiscus } from "./AutoMovieArchetypeDiscus";

test("The discus keeps its measured rim and hook with a separate drawn profile", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const drawing = AutoMovieArchetypeSketch.revolve([
      { x: 0, y: 0 }, { x: 0.015, y: 0.01 }, { x: 0, y: 0.02 },
    ]);
    const part = AutoMovieArchetypeDiscus.part({
      diameter: 0.22, thickness: 0.044, flat: 0.055, rim: 0.006, hook: 0.035, drawing,
      massKg: 2.3,
      colors: { disc: "#125368", rim: "#235391" },
      material: "wood",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 2.3, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "wood"));
    for (const [member, color] of [
      ["discus/disc", "#125368"],
      ["discus/rim", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPart(part, (reader) => {
      reader.stands("grip", [0, 0.022, 0]);
      reader.stands("edge", [0, 0.025, 0.107]);
    });
    const edge = product.sites!.find(({ id }) => id === "edge");
    assert.ok(edge?.surface?.type === "line");
    assert.equal(edge.surface.points.length, 2);
    assertNear(edge.surface.points[1]!.x - edge.surface.points[0]!.x, 0.035, "edge length");
    readPartPieces(part, (_, points) => {
      const vertices = points("disc");
      for (const [x, y, z] of [
        [0.0275, 0, 0],
        [0.0275, 0.044, 0],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "low");
    readPartPieces(part, (_, points) => {
      const vertices = points("disc");
      for (const [x, y, z] of [
        [0.015, 0.01, 0],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "high");
  } finally {
    compiler.close();
  }
});
