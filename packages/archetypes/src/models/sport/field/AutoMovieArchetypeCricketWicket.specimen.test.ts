import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCricketWicket } from "./AutoMovieArchetypeCricketWicket";

test("The turned bails rest between three grooved stumps and can be omitted", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeCricketWicket.part({
      height: 0.72, width: 0.23, diameter: 0.04, groove: 0.012, grooveWidth: 0.014,
      crown: 0.03, buried: 0.1, barrelLength: 0.054, barrelDiameter: 0.016,
      longSpigot: 0.03, shortSpigot: 0.02, spigotDiameter: 0.01, bails: true,
      massKg: 2.1,
      colors: { wood: "#125368" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 2.1, "whole mass");
    for (const [member, color] of [
      ["leftStump", "#125368"],
      ["rightStump", "#125368"],
      ["middleStump", "#125368"],
      ["leftBail", "#125368"],
      ["rightBail", "#125368"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPart(part, (reader) => {
      reader.stands("leftStump", [-0.095, 0.304, 0]);
      reader.stands("rightBail", [0.0475, 0.713, 0]);
    });
    readPartPieces(part, (piece) => {
      assertNear(piece("middleStump").y.low, -0.1, "middleStump y low");
      assertNear(piece("middleStump").y.high, 0.72, "middleStump y high");
      assertNear(piece("middleStump").x.size, 0.04, "middleStump x size");
      assertNear(piece("rightBailSpigot").x.low, 0.0005, "rightBailSpigot x low");
      assertNear(piece("rightBailSpigot").x.high, 0.1045, "rightBailSpigot x high");
      assertNear(piece("rightBailSpigot").z.size, 0.01, "rightBailSpigot z size");
      assertNear(piece("rightBail").z.size, 0.016, "rightBail z size");
    });
    readPartPieces(part, (_, points) => {
      const vertices = points("middleStump");
      for (const [x, y, z] of [
        [0.018734994, 0.708, 0.007],
        [0.013266499, 0.72, 0.007],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "low");
    const bare = readPartProducts(compiler, AutoMovieArchetypeCricketWicket.part({ bails: false }));
    assert.deepEqual(bare.errors, []);
    assert.deepEqual(bare.sites!.map(({ id }) => id).sort(), ["leftStump", "middleStump", "rightStump"]);
    assert.ok(Object.keys(bare.solids!).every((id) => !id.includes("Bail")));
  } finally {
    compiler.close();
  }
});
