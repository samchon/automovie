import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeTightrope } from "./AutoMovieArchetypeTightrope";

test("keeps the ends on the posts while the wire sags between them", () => {
  const part = AutoMovieArchetypeTightrope.part({
    height: 1.5, span: 5, postRadius: 0.075, diameter: 0.026, overhang: 0.16,
    sag: 0.32, material: "composite",
    colors: { posts: "#124563", wire: "#224564" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      leftPost: "#124563",
      rightPost: "#124563",
      "wireMiddle/wire": "#224564",
    });
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "composite"));
    const bar = product.sites!.find(({ id }) => id === "bar")?.surface;
    assert.ok(bar?.type === "line");
    assertNear(bar.points.at(-1)!.x - bar.points[0]!.x, 5, "bar length");
    assertNear(bar.radius, 0.013, "bar radius");
    const model = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePart.model("rope", AutoMovieArchetypePart.use(part))));
    const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["mesh"], sites: [] }));
    const wire = model.model.parts.find(({ id }) => id.includes("wireMiddle/wire"))!;
    for (const wireSag of [0, 0.16, 0.32]) {
      const { mesh } = requireArchetypeFixture(reader.read({
        type: "mesh", part: wire.id, state: { wireSag: [wireSag] },
      }));
      // The two symmetric rims remain centred on their posts at every bend.
      const points = Array.from({ length: mesh.positions.length / 3 }, (_, i) =>
        [mesh.positions[3 * i]!, mesh.positions[3 * i + 1]!] as const);
      for (const x of [-2.575, 2.575]) {
        const rim = points.filter(([u]) => Math.abs(u - x) < 0.002).map(([, y]) => y);
        assert.ok(rim.length >= 3);
        assert.ok(Math.abs((Math.min(...rim) + Math.max(...rim)) / 2 - 1.5) < 1e-6);
      }
      assert.ok(Math.abs(Math.min(...points.map(([, y]) => y)) - (1.487 - wireSag)) < 0.000065);
    }
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const leftPost = extent("leftPost");
    assertTriple([leftPost.x.size, leftPost.y.size, leftPost.z.size], [0.15, 1.66, 0.15], "leftPost");
    const rightPost = extent("rightPost");
    assertTriple([rightPost.x.size, rightPost.y.size, rightPost.z.size], [0.15, 1.66, 0.15], "rightPost");
    assertNear(leftPost.x.low, 2.5, "left inner face");
    assertNear(rightPost.x.high, -2.5, "right inner face");
  });
});
