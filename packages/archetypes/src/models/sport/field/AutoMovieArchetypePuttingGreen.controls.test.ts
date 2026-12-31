import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePuttingGreen } from "./AutoMovieArchetypePuttingGreen";

test("sinks the bottom of an authored cup beneath a square green", () => {
  const part = AutoMovieArchetypePuttingGreen.part({
    side: 4.5, hole: { diameter: 0.12, depth: 0.13, floor: 0.012 }, massKg: 760,
    colors: { cup: "#124563", turf: "#224564" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 760, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      cupBottom: "#124563",
      turf: "#224564",
    });
    const green = product.sites!.find(({ id }) => id === "green")?.surface;
    assert.ok(green?.type === "patch");
    const greenX = green.outline.map(({ x }) => x);
    const greenZ = green.outline.map(({ z }) => z);
    assertNear(Math.max(...greenX) - Math.min(...greenX), 4.5, "green width");
    assertNear(Math.max(...greenZ) - Math.min(...greenZ), 4.5, "green depth");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const turf = extent("turf");
    assertTriple([turf.x.size, turf.y.size, turf.z.size], [4.5, 0.142, 4.5], "turf");
    const cupBottom = extent("cupBottom");
    assertTriple([cupBottom.x.size, cupBottom.y.size, cupBottom.z.size], [0.12, 0.012, 0.12], "cupBottom");
    assertNear(cupBottom.y.high, -0.13, "playable depth");
    assertNear(cupBottom.y.low, turf.y.low, "common underside");
  });
});
