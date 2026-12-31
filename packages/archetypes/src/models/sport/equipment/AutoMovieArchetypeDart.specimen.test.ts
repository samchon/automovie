import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeDart } from "./AutoMovieArchetypeDart";

test("The dart carries a custom flight behind the barrel and steel point", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeDart.part({
      length: 0.16, pointLength: 0.03, barrelLength: 0.05, barrelDiameter: 0.008,
      flightWidth: 0.04,
      build: {
        needle: 0.4, stem: 0.65,
        flight: {
          long: 1.2, thick: 0.01,
          edge: [{ out: 0.6, up: 0 }, { out: 1, up: 0.3 }, { out: 1, up: 0.55 }],
        },
      },
      massKg: 0.025,
      colors: { point: "#125368", barrel: "#235391", stem: "#345414", flight: "#455437" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.025, "whole mass");
    for (const [member, color] of [
      ["needle", "#125368"],
      ["barrel", "#235391"],
      ["stem", "#345414"],
      ["vane1", "#455437"],
      ["vane2", "#455437"],
      ["vane3", "#455437"],
      ["vane4", "#455437"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPart(part, (reader) => {
      reader.stands("tip", [0, 0.16, 0]);
      reader.stands("grip", [0, 0.105, 0]);
    });
    readPartPieces(part, (piece) => {
      assertNear(piece("barrel").y.low, 0.08, "barrel y low");
      assertNear(piece("barrel").y.high, 0.13, "barrel y high");
      assertNear(piece("barrel").x.size, 0.008, "barrel x size");
      assertNear(piece("needle").x.size, 0.0032, "needle x size");
      assertNear(piece("stem").x.size, 0.0052, "stem x size");
      assertNear(piece("vane1").y.size, 0.048, "vane1 y size");
      assertNear(piece("vane1").x.size, 0.02, "vane1 x size");
      assertNear(piece("vane1").z.size, 0.0004, "vane1 z size");
    });
    readPartPieces(part, (_, points) => {
      assert.ok(points("vane1").some(([x, y]) =>
        Math.abs(x - 0.02) < 1e-6 && Math.abs(y - 0.0144) < 1e-6,
      ));
    });
  } finally {
    compiler.close();
  }
});
