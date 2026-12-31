import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeTrampoline } from "./AutoMovieArchetypeTrampoline";

test("puts the feet under the outside margin and keeps all four hem contact strips", () => {
  const part = AutoMovieArchetypeTrampoline.part({
    width: 2, length: 4, margin: 0.36, railRadius: 0.04, height: 1.1,
    hemEdges: true, springs: { side: 6, end: 4, radius: 0.007 },
    colors: { frame: "#124563", bed: "#224564" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      railLeft: "#124563",
      railRight: "#124563",
      bed: "#224564",
    });
    assertTriple(product.ports!.rightHemEdge!.xyz, [-1, 1.1, 0], "rightHemEdge");
    assertTriple(product.ports!.backHemEdge!.xyz, [0, 1.1, -2], "backHemEdge");
    const leftHemEdge = product.sites!.find(({ id }) => id === "leftHemEdge")?.surface;
    assert.ok(leftHemEdge?.type === "patch");
    const leftHemEdgeX = leftHemEdge.outline.map(({ x }) => x);
    const leftHemEdgeZ = leftHemEdge.outline.map(({ z }) => z);
    assertNear(Math.max(...leftHemEdgeX) - Math.min(...leftHemEdgeX), 4, "leftHemEdge width");
    assertNear(Math.max(...leftHemEdgeZ) - Math.min(...leftHemEdgeZ), 0.028, "leftHemEdge depth");
    const frontHemEdge = product.sites!.find(({ id }) => id === "frontHemEdge")?.surface;
    assert.ok(frontHemEdge?.type === "patch");
    const frontHemEdgeX = frontHemEdge.outline.map(({ x }) => x);
    const frontHemEdgeZ = frontHemEdge.outline.map(({ z }) => z);
    assertNear(Math.max(...frontHemEdgeX) - Math.min(...frontHemEdgeX), 2, "frontHemEdge width");
    assertNear(Math.max(...frontHemEdgeZ) - Math.min(...frontHemEdgeZ), 0.028, "frontHemEdge depth");
    for (const [one, other] of [["leftHemEdge", "rightHemEdge"], ["frontHemEdge", "backHemEdge"]])
      assert.deepEqual(product.sites!.find(({ id }) => id === one)?.surface,
        product.sites!.find(({ id }) => id === other)?.surface);
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const railLeft = extent("railLeft");
    assertTriple([railLeft.x.size, railLeft.y.size, railLeft.z.size], [0.08, 0.08, 4.64], "railLeft");
    const railFront = extent("railFront");
    assertTriple([railFront.x.size, railFront.y.size, railFront.z.size], [2.64, 0.08, 0.08], "railFront");
    for (const [name, x, z] of [
      ["leg1", 1.32, 2.32], ["leg2", -1.32, 2.32],
      ["leg3", 1.32, -2.32], ["leg4", -1.32, -2.32],
    ] as const) {
      const foot = extent(name);
      assertTriple([foot.x.low, foot.y.low, foot.z.low], [x - 0.04, 0, z - 0.04], name);
      assertTriple([foot.x.high, foot.y.high, foot.z.high], [x + 0.04, 1.1, z + 0.04], name);
    }
  });
});
