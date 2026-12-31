import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBaseballBat } from "./AutoMovieArchetypeBaseballBat";

test("The two grips and striking face sit on the stated turned sections", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeBaseballBat.part({
      length: 0.86, barrelLength: 0.26, handleLength: 0.28, diameter: 0.064,
      handleDiameter: 0.026, knobDiameter: 0.052, knobLength: 0.022,
      hands: 0.24, tipDiameter: 0.05, tipLength: 0.024, sweet: 0.13,
      massKg: 0.92,
      colors: { wood: "#125368" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.92, "whole mass");
    for (const [member, color] of [
      ["knob", "#125368"],
      ["handle", "#125368"],
      ["taper", "#125368"],
      ["barrel", "#125368"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    for (const name of ["primaryGrip", "supportGrip"]) {
      const hold = product.sites!.find(({ id }) => id === name);
      assert.ok(hold?.surface?.type === "line");
      const { points, radius } = hold.surface;
      assert.equal(points.length, 2);
      assertNear(points[1]!.x - points[0]!.x, 0.12, name + " span");
      assertNear(radius, 0.013, name + " radius");
      assert.deepEqual(hold.holds, { turnX: { type: "open" } });
    }
    readPart(part, (reader) => {
      reader.stands("primaryGrip", [0, 0.202, 0]);
      reader.stands("supportGrip", [0, 0.082, 0]);
      reader.stands("grip", [0, 0.142, 0]);
      reader.stands("face", [0, 0.73, 0.032]);
    });
    readPartPieces(part, (piece) => {
      assertNear(piece("knob").x.size, 0.052, "knob x size");
      assertNear(piece("handle").x.size, 0.026, "handle x size");
      assertNear(piece("handle").y.low, 0.022, "handle y low");
      assertNear(piece("handle").y.high, 0.28, "handle y high");
      assertNear(piece("barrel").y.low, 0.6, "barrel y low");
      assertNear(piece("barrel").y.high, 0.86, "barrel y high");
    });
    readPartPieces(part, (_, points) => {
      const vertices = points("barrel");
      for (const [x, y, z] of [
        [0.032, 0.836, 0],
        [0.025, 0.86, 0],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "high");
  } finally {
    compiler.close();
  }
});
