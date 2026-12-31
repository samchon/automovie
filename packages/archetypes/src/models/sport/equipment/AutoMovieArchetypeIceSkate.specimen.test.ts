import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeIceSkate } from "./AutoMovieArchetypeIceSkate";

test("A ground runner supports the boot between two holders and a flexing cuff", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeIceSkate.part({
      foot: 0.3, blade: 0.28, width: 0.11, sole: 0.04, collar: 0.12,
      holder: 0.03, steel: 0.016, thickness: 0.004, wall: 0.006, quarter: 0.08,
      cuffLength: 0.14, cuffWidth: 0.09, toe: 0.06, flex: 32,
      holderLength: 0.05, holderWidth: 0.025, holderSpacing: 0.18,
      hollow: 0.01, rocker: 2.8,
      massKg: 0.81,
      colors: { runner: "#125368", edges: "#235391", holders: "#345414", boot: "#455437", toeCap: "#565460", ankleShell: "#675483" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.81, "whole mass");
    for (const [member, color] of [
      ["runner", "#125368"],
      ["edgeLeft", "#235391"],
      ["edgeRight", "#235391"],
      ["holderFront", "#345414"],
      ["holderRear", "#345414"],
      ["skate/boot", "#455437"],
      ["skate/quarter", "#455437"],
      ["toeCap", "#565460"],
      ["ankleShell/ankleShell", "#675483"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPart(part, (reader) => {
      reader.stands("boot", [0, 0.086, -0.075]);
      reader.stands("leftEdge", [0.002, 0, 0]);
      reader.stands("rightEdge", [-0.002, 0, 0]);
    });
    readPartPieces(part, (piece) => {
      assertNear(piece("holderFront").x.size, 0.025, "holderFront x size");
      assertNear(piece("holderFront").z.low, 0.065, "holderFront z low");
      assertNear(piece("holderFront").z.high, 0.115, "holderFront z high");
      assertNear(piece("holderRear").z.low, -0.115, "holderRear z low");
      assertNear(piece("holderFront").y.low, 0.016, "holderFront y low");
      assertNear(piece("holderFront").y.high, 0.046, "holderFront y high");
      assertNear(piece("boot").y.size, 0.04, "boot y size");
      assertNear(piece("toeCap").y.size, 0.006, "toeCap y size");
      assertNear(piece("toeCap").y.low, 0.166, "toeCap y low");
      assertNear(piece("toeCap").z.size, 0.06, "toeCap z size");
      assertNear(piece("toeCap").x.size, 0.11, "toeCap x size");
      assertNear(piece("ankleShell").z.size, 0.14, "ankleShell z size");
      assertNear(piece("ankleShell").y.size, 0.12, "ankleShell y size");
      assertNear(piece("ankleShell").x.size, 0.09, "ankleShell x size");
    });
    readPartPieces(part, (_, points) => {
      const vertices = points("runner");
      for (const [x, y, z] of [
        [0.002, 0.0002, 0],
        [0.002, 0.0037, 0.14],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "low");
    readPart(part, (reader) => {
      reader.port("boot", { ankle: 0 });
      reader.port("boot", { ankle: 32 });
      reader.refuses({ ankle: -1 }, { ankle: 33 });
    });
  } finally {
    compiler.close();
  }
});
