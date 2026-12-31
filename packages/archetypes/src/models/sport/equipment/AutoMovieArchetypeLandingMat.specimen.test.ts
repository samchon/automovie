import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeLandingMat } from "./AutoMovieArchetypeLandingMat";

test("The landing bed and two pads leave an opening for the box", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeLandingMat.part({
      kind: "poleVault", frontPads: true, width: 6.4, length: 5.2, height: 0.95,
      padLength: 1.8, boxGap: 0.8,
      massKg: 475,
      color: "#125368",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 475, "whole mass");
    for (const [member, color] of [
      ["mat/bed", "#125368"],
      ["leftPad", "#125368"],
      ["rightPad", "#125368"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    readPart(part, (reader) => {
      reader.stands("top", [0, 0.95, 0.9]);
    });
    const top = product.sites!.find(({ id }) => id === "top")?.surface;
    assert.ok(top?.type === "patch");
    assert.equal(top.outline.length, 4);
    for (const { x, z } of top.outline) {
      assertNear(Math.abs(x), 3.2, "top half width");
      assertNear(Math.abs(z), 2.6, "top half depth");
    }
    readPartPieces(part, (piece) => {
      assertNear(piece("bed").y.size, 0.95, "bed y size");
      assertNear(piece("bed").z.size, 5.2, "bed z size");
      assertNear(piece("leftPad").z.size, 1.8, "leftPad z size");
      assertNear(piece("leftPad").x.low, 0.4, "leftPad x low");
      assertNear(piece("rightPad").x.high, -0.4, "rightPad x high");
      assertNear(piece("rightPad").x.low, -3.2, "rightPad x low");
    });
  } finally {
    compiler.close();
  }
});
