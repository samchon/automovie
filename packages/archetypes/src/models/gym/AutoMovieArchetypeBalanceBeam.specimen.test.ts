import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBalanceBeam } from "./AutoMovieArchetypeBalanceBeam";

test("A padded beam stands on two braced feet under a narrower walking surface", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeBalanceBeam.part({
      length: 4.8, width: 0.12, height: 1.25, sectionWidth: 0.16, sectionDepth: 0.2,
      padding: 0.14, stands: 3.8, baseWidth: 0.92, baseHeight: 0.07, baseDepth: 0.21,
      postWidth: 0.08, postDepth: 0.1, brace: 0.032,
      massKg: 92,
      material: "wood",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 92, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "wood"));
    const top = product.sites!.find(({ id }) => id === "top")?.surface;
    assert.ok(top?.type === "patch");
    assert.equal(top.outline.length, 4);
    for (const { x, z } of top.outline) {
      assertNear(Math.abs(x), 0.06, "top half width");
      assertNear(Math.abs(z), 2.4, "top half depth");
    }
    readPartPieces(part, (piece) => {
      assertNear(piece("frontPad").x.size, 0.16, "frontPad x size");
      assertNear(piece("frontPad").y.size, 0.2, "frontPad y size");
      assertNear(piece("frontPad").z.size, 0.14, "frontPad z size");
      assertNear(piece("frontFoot").z.low, 1.795, "frontFoot z low");
      assertNear(piece("frontFoot").y.size, 0.07, "frontFoot y size");
      assertNear(piece("frontFoot").z.size, 0.21, "frontFoot z size");
      assertNear(piece("frontFoot").x.size, 0.92, "frontFoot x size");
      assertNear(piece("frontPost").x.size, 0.08, "frontPost x size");
      assertNear(piece("frontPost").z.size, 0.1, "frontPost z size");
      assertNear(piece("backPost").y.high, 1.05, "backPost y high");
      assertNear(piece("frontLeftBrace").z.size, 0.032, "frontLeftBrace z size");
    });
  } finally {
    compiler.close();
  }
});
