import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeTransitionRack as TransitionRack } from "./AutoMovieArchetypeTransitionRack";

test("rests all four splayed legs at the ends of the carrying bar", () => {
  const part = TransitionRack.part({
    length: 2, height: 1.03, barDiameter: 0.06, legDiameter: 0.04, spread: 0.5, massKg: 17,
    colors: { frame: "#124563" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 17, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      bar: "#124563",
    });
    assertTriple(product.ports!.bar!.xyz, [0, 1.03, 0], "bar");
    const bar = product.sites!.find(({ id }) => id === "bar")?.surface;
    assert.ok(bar?.type === "patch");
    const barX = bar.outline.map(({ x }) => x);
    const barZ = bar.outline.map(({ z }) => z);
    assertNear(Math.max(...barX) - Math.min(...barX), 2, "bar width");
    assertNear(Math.max(...barZ) - Math.min(...barZ), 0.06, "bar depth");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const bar = extent("bar");
    assertTriple([bar.x.size, bar.y.size, bar.z.size], [2, 0.06, 0.06], "bar");
    for (const side of ["left", "right"])
      for (const way of ["front", "back"]) {
        const leg = extent(side + "_" + way);
        assertNear(leg.x.size, 0.04, "leg diameter");
        assertNear(leg.y.low, 0, "floor");
        assertNear(way === "front" ? leg.z.high : -leg.z.low, 0.51, "splayed foot");
      }
  });
});
