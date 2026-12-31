import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePullUpBar } from "./AutoMovieArchetypePullUpBar";

test("leaves the free hand span between uprights on separate foot plates", () => {
  const part = AutoMovieArchetypePullUpBar.part({
    kind: "gym", height: 2.1, length: 1.3, diameter: 0.04, upright: 0.035,
    plate: 0.18, plateThickness: 0.02, material: "aluminium",
    colors: { frame: "#124563", bar: "#224564" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      leftUpright: "#124563",
      rightUpright: "#124563",
      bar: "#224564",
    });
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "aluminium"));
    const bar = product.sites!.find(({ id }) => id === "bar")?.surface;
    assert.ok(bar?.type === "line");
    assertNear(bar.points.at(-1)!.x - bar.points[0]!.x, 1.3, "bar length");
    assertNear(bar.radius, 0.02, "bar radius");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const leftUpright = extent("leftUpright");
    assertTriple([leftUpright.x.size, leftUpright.y.size, leftUpright.z.size], [0.07, 2.1, 0.07], "leftUpright");
    const leftPlate = extent("leftPlate");
    assertTriple([leftPlate.x.size, leftPlate.y.size, leftPlate.z.size], [0.18, 0.02, 0.18], "leftPlate");
    const bar = extent("bar");
    assertTriple([bar.x.size, bar.y.size, bar.z.size], [1.37, 0.04, 0.04], "bar");
    assertNear(leftUpright.x.low, 0.65, "inside face");
    assertNear(leftUpright.y.low, leftPlate.y.high, "plate supports post");
  });
});
