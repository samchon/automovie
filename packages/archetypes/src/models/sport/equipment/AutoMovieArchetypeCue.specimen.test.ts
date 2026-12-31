import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCue } from "./AutoMovieArchetypeCue";

test("A cue fits the ferrule, leather and threaded joint to the two grips", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeCue.part({
      length: 1.5, buttLength: 0.75, joint: 0.022, collar: 0.025, pin: 0.009,
      taper: 0.32, ferrule: 0.02, leather: 0.005, butt: 0.032, tip: 0.012,
      massKg: 0.55,
      colors: { butt: "#125368", joint: "#235391", pin: "#345414", shaft: "#455437", ferrule: "#565460", tip: "#675483" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.55, "whole mass");
    for (const [member, color] of [
      ["cue/butt:", "#125368"],
      ["buttCollar", "#235391"],
      ["shaftCollar", "#235391"],
      ["cue/pin", "#345414"],
      ["cue/shaft:", "#455437"],
      ["ferrule", "#565460"],
      ["cue/tip", "#675483"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPart(part, (reader) => {
      reader.stands("tip", [0.75, 0.016, 0]);
    });
    const buttGrip = product.sites!.find(({ id }) => id === "buttGrip");
    assert.ok(buttGrip?.surface?.type === "line");
    assert.equal(buttGrip.surface.points.length, 2);
    assertNear(buttGrip.surface.points[1]!.x - buttGrip.surface.points[0]!.x, 0.725, "buttGrip length");
    assertNear(buttGrip.surface.radius, 0.0135, "buttGrip radius");
    const shaftGrip = product.sites!.find(({ id }) => id === "shaftGrip");
    assert.ok(shaftGrip?.surface?.type === "line");
    assert.equal(shaftGrip.surface.points.length, 2);
    assertNear(shaftGrip.surface.points[1]!.x - shaftGrip.surface.points[0]!.x, 0.7, "shaftGrip length");
    readPartPieces(part, (piece) => {
      assertNear(piece("butt").x.low, -0.75, "butt x low");
      assertNear(piece("shaftCollar").x.low, 0, "shaftCollar x low");
      assertNear(piece("shaftCollar").x.high, 0.025, "shaftCollar x high");
      assertNear(piece("shaftCollar").z.size, 0.022, "shaftCollar z size");
      assertNear(piece("pin").z.size, 0.009, "pin z size");
      assertNear(piece("pin").x.size, 0.025, "pin x size");
      assertNear(piece("ferrule").x.size, 0.02, "ferrule x size");
      assertNear(piece("tip").x.size, 0.005, "tip x size");
      assertNear(piece("tip").z.size, 0.012, "tip z size");
    });
    readPartPieces(part, (_, points) => {
      const vertices = points("shaft");
      for (const [x, y, z] of [
        [0.405, 0.022, 0],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "low");
  } finally {
    compiler.close();
  }
});
