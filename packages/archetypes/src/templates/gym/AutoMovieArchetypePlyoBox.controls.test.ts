import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePlyoBox } from "./AutoMovieArchetypePlyoBox";

test("fits the lid inside the painted shell and rejects a negative clear width", () => {
  const part = AutoMovieArchetypePlyoBox.part({
    width: 0.5, depth: 0.65, height: 0.42, board: 0.022, material: "composite",
    colors: { box: "#124563" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      lid: "#124563",
      bottom: "#124563",
    });
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "composite"));
    const top = product.sites!.find(({ id }) => id === "top")?.surface;
    assert.ok(top?.type === "patch");
    const topX = top.outline.map(({ x }) => x);
    const topZ = top.outline.map(({ z }) => z);
    assertNear(Math.max(...topX) - Math.min(...topX), 0.5, "top width");
    assertNear(Math.max(...topZ) - Math.min(...topZ), 0.65, "top depth");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const lid = extent("lid");
    assertTriple([lid.x.size, lid.y.size, lid.z.size], [0.456, 0.022, 0.606], "lid");
  });
  refusePart(AutoMovieArchetypePlyoBox.part({ width: 0.5, depth: 0.65, height: 0.6, board: 0.26 }),
    /width|lid|bottom|positive/iu);
});
