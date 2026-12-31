import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeRing } from "./AutoMovieArchetypeRing";

test("matches the highest rope grip and the four post caps to their sections", () => {
  const part = AutoMovieArchetypeRing.part({
    size: 4.8, apron: 0.5, platform: 0.45, postInset: 0.22, postDiameter: 0.16,
    levels: [0.5, 1.1], rope: 0.036, material: "wood",
    colors: { platform: "#124563", posts: "#224564", ropes: "#324565" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564", "#324565"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      platform: "#124563",
      corner1Post: "#224564",
      northRope2: "#324565",
    });
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "wood"));
    assertTriple(product.ports!.corner1!.xyz, [2.68, 1.55, 2.68], "corner1");
    const northRope = product.sites!.find(({ id }) => id === "northRope")?.surface;
    assert.ok(northRope?.type === "line");
    assertNear(northRope.points.at(-1)!.x - northRope.points[0]!.x, 4.8, "northRope length");
    assertNear(northRope.radius, 0.018, "northRope radius");
    const eastRope = product.sites!.find(({ id }) => id === "eastRope")?.surface;
    assert.ok(eastRope?.type === "line");
    assertNear(eastRope.points.at(-1)!.x - eastRope.points[0]!.x, 4.8, "eastRope length");
    assertNear(eastRope.radius, 0.018, "eastRope radius");
    for (const id of ["corner1", "corner2", "corner3", "corner4"]) {
      const cap = product.sites!.find((site) => site.id === id)?.surface;
      assert.ok(cap?.type === "patch");
      for (const { x, z } of cap.outline) assertNear(Math.hypot(x, z), 0.08, id);
    }
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const corner1Post = extent("corner1Post");
    assertTriple([corner1Post.x.size, corner1Post.y.size, corner1Post.z.size], [0.16, 1.1, 0.16], "corner1Post");
    const northRope2 = extent("northRope2");
    assertTriple([northRope2.x.size, northRope2.y.size, northRope2.z.size], [4.8, 0.036, 0.036], "northRope2");
  });
});
