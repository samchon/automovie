import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeParallelBars } from "./AutoMovieArchetypeParallelBars";

test("sets the oval section, supporting span and outboard feet separately", () => {
  const part = AutoMovieArchetypeParallelBars.part({
    kind: "dipStation", length: 1.2, top: 1.1, spacing: 0.58, diameter: 0.044, rise: 0.06,
    posts: 0.8, upright: 0.032, girder: 0.09, foot: 0.22, material: "aluminium",
    colors: { bars: "#124563", frame: "#224564" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      barLeft: "#124563",
      barRight: "#124563",
      leftGirder: "#224564",
      rightGirder: "#224564",
    });
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "aluminium"));
    assertTriple(product.ports!.leftGrip!.xyz, [0.29, 1.07, 0], "leftGrip");
    const rightGrip = product.sites!.find(({ id }) => id === "rightGrip")?.surface;
    assert.ok(rightGrip?.type === "line");
    assertNear(rightGrip.points.at(-1)!.x - rightGrip.points[0]!.x, 1.2, "rightGrip length");
    assertNear(rightGrip.radius, 0.022, "rightGrip radius");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const leftGirder = extent("leftGirder");
    assertTriple([leftGirder.x.size, leftGirder.y.size, leftGirder.z.size], [0.09, 0.09, 0.98], "leftGirder");
    const rightFrontFoot = extent("rightFrontFoot");
    assertTriple([rightFrontFoot.x.size, rightFrontFoot.y.size, rightFrontFoot.z.size], [0.22, 0.09, 0.09], "rightFrontFoot");
    const leftBackUpright = extent("leftBackUpright");
    assertTriple([leftBackUpright.x.size, leftBackUpright.y.size, leftBackUpright.z.size], [0.064, 0.95, 0.064], "leftBackUpright");
    const barLeft = extent("barLeft");
    assertTriple([barLeft.x.size, barLeft.y.size, barLeft.z.size], [0.044, 0.06, 1.2], "barLeft");
    assertNear(leftBackUpright.z.low, -0.432, "back support");
    assertNear(extent("leftFrontUpright").z.high, 0.432, "front support");
    assertNear(leftBackUpright.y.high, barLeft.y.low, "support meets oval");
  });
});
