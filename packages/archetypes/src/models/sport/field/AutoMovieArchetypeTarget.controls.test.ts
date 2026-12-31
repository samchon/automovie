import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeTarget } from "./AutoMovieArchetypeTarget";

test("locates the scoring face in front of a sized archery backing", () => {
  const part = AutoMovieArchetypeTarget.part({
    kind: "archery", face: 1, width: 1.3, height: 1.2, depth: 0.22,
    layer: 0.008, middle: 1.45, massKg: 26,
    colors: { body: "#124563", gold: "#224564", red: "#324565", blue: "#424566", black: "#524567", white: "#624568", stand: "#724569" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 26, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564", "#324565", "#424566", "#524567", "#624568", "#724569"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      body: "#124563",
      ring1: "#224564",
      ring2: "#324565",
      ring3: "#424566",
      ring4: "#524567",
      ring5: "#624568",
      legLeft: "#724569",
      legRight: "#724569",
    });
    assertTriple(product.ports!.face!.xyz, [0, 1.45, 0.228], "face");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const body = extent("body");
    assertTriple([body.x.size, body.y.size, body.z.size], [1.3, 1.2, 0.22], "body");
    const ring1 = extent("ring1");
    assertTriple([ring1.x.size, ring1.y.size, ring1.z.size], [0.2, 0.2, 0.008], "ring1");
    assertNear(ring1.z.low, body.z.high, "paint against target");
    assertNear(extent("ring5").x.size, 1, "scoring diameter");
  });
  refusePart(AutoMovieArchetypeTarget.part({ kind: "dartboard", form: { sectors: 1 } }), /alternate round a ring|sectors/u);
});
