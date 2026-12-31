import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeJavelin } from "./AutoMovieArchetypeJavelin";

test("The grip stands proud of the shaft between the javelin gauges", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeJavelin.part({
      length: 2.64, diameter: 0.028, balance: 1.02, cordWidth: 0.16,
      headLength: 0.3, tip: 0.0035, nose: 0.69, headEnd: 0.78, front: 0.9,
      rear: 0.94, tail: 0.51, end: 0.007, cordThickness: 0.004,
      massKg: 0.83,
      colors: { head: "#125368", shaft: "#235391", cord: "#345414" },
      material: "aluminium",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.83, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "aluminium"));
    const colors = Object.values(product.looks!).map((look) => look.color);
    for (const color of ["#125368", "#235391", "#345414"]) assert.ok(colors.includes(color), color);
    for (const [member, expected] of [
      ["head", "#125368"], ["shaft", "#235391"], ["tail", "#235391"], ["cord", "#345414"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(`javelin/${member}:`));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, expected, id);
    }
    readPart(part, (reader) => {
      reader.stands("grip", [0, 1.02, 0]);
    });
    const grip = product.sites!.find(({ id }) => id === "grip");
    assert.ok(grip?.surface?.type === "line");
    assert.equal(grip.surface.points.length, 2);
    assertNear(grip.surface.points[1]!.x - grip.surface.points[0]!.x, 0.16, "grip length");
    assertNear(grip.surface.radius, 0.018, "grip radius");
    assert.deepEqual(grip.holds, { turnX: { type: "open" } });
    readPartPieces(part, (_, points) => {
      const vertices = points("javelin");
      for (const [x, y, z] of [
        [0.00175, 0, 0],
        [0.00966, 0.15, 0],
        [0.01092, 0.3, 0],
        [0.0126, 0.51, 0],
        [0.014, 1.02, 0],
        [0.01316, 1.83, 0],
        [0.00714, 2.49, 0],
        [0.0035, 2.64, 0],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "low");
  } finally {
    compiler.close();
  }
});
