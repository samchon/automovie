import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePoloMallet } from "./AutoMovieArchetypePoloMallet";

test("allocates the head separately and sets the sling behind the hand", () => {
  const part = AutoMovieArchetypePoloMallet.part({
    length: 1.3, headLength: 0.24, headDiameter: 0.05, caneDiameter: 0.016,
    gripLength: 0.22, gripDiameter: 0.03, slingHeight: 0.14, slingDiameter: 0.01,
    massKg: 0.52, headKg: 0.23,
    colors: { cane: "#124563", head: "#224564", grip: "#324565", sling: "#424566" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.52, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564", "#324565", "#424566"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      shaft: "#124563",
      head: "#224564",
      grip: "#324565",
      sling: "#424566",
    });
    assertTriple(product.ports!.grip!.xyz, [0, 1.19, 0], "grip");
    assertTriple(product.ports!.sling!.xyz, [0, 1.23, -0.02], "sling");
    assertTriple(product.ports!.head!.xyz, [0, 0.025, 0], "head");
    const head = Object.entries(product.masses!).find(([name]) => name.includes("head"));
    assertNear(head![1], 0.23, "head alone");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const head = extent("head");
    assertTriple([head.x.size, head.y.size, head.z.size], [0.24, 0.05, 0.05], "head");
    const shaft = extent("shaft");
    assertTriple([shaft.x.size, shaft.y.size, shaft.z.size], [0.016, 1.055, 0.016], "shaft");
    const grip = extent("grip");
    assertTriple([grip.x.size, grip.y.size, grip.z.size], [0.03, 0.22, 0.03], "grip");
    assertNear(extent("sling").z.size, 0.01, "sling cord");
  });
});
