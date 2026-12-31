import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSpringboard } from "./AutoMovieArchetypeSpringboard";

test("keeps two rows of springs against the underside of a moving arched deck", () => {
  const part = AutoMovieArchetypeSpringboard.part({
    colors: { base: "#124563", board: "#224564" },
    length: 1, width: 0.52, height: 0.19, front: 0.05, crest: 0.72, arch: 0.025,
    deck: 0.026, base: 0.018, baseLength: 0.84, springs: 2, rows: [0.5, 1],
    spring: 0.042, press: 5, material: "wood",
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertPieceColors(product, {
      "base/base": "#124563",
      "deck/deck": "#224564",
    });
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "wood"));
    assertTriple(product.ports!.top!.xyz, [0, 0.19, 0.22], "top");
    const top = product.sites!.find(({ id }) => id === "top")?.surface;
    assert.ok(top?.type === "patch");
    const topX = top.outline.map(({ x }) => x);
    const topZ = top.outline.map(({ z }) => z);
    assertNear(Math.max(...topX) - Math.min(...topX), 0.52, "top width");
    assertNear(Math.max(...topZ) - Math.min(...topZ), 0.56, "top depth");
    const model = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePart.model("board", AutoMovieArchetypePart.use(part))));
    const reader = requireArchetypeFixture(compiler.model.prepare(model, {
      tables: ["span"], sites: [],
    }));
    assert.equal(product.lines!.length, 4);
    for (const { id, radius } of product.lines!) {
      assertNear(radius!, 0.021, id);
      const x = id.endsWith("x1") ? -0.13 : 0.13;
      const crest = id.includes("spring2");
      const run = crest ? 0.72 : 0.36;
      const seat = product.ports![id]!.xyz;
      assertNear(seat[2], run - 0.5, "row position");
      if (crest) assertNear(seat[1], 0.164, "deck underside");
      else assert.ok(seat[1] > 0.094, "arched above the straight chord");
      for (const press of [0, 2.5, 5]) {
        const { span } = requireArchetypeFixture(reader.read({ type: "span", line: id, state: { press: [press] } }));
        const angle = press * Math.PI / 180;
        const above = seat[1] - 0.05;
        assertTriple([span.from.x, span.from.y, span.from.z], [x, 0.018, run - 0.5], "fixed spring foot");
        assertTriple([span.to.x, span.to.y, span.to.z], [
          x, 0.05 + above * Math.cos(angle) - run * Math.sin(angle),
          -0.5 + run * Math.cos(angle) + above * Math.sin(angle),
        ], "underside follows deck");
      }
    }
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const base = extent("base/base");
    assertTriple([base.x.size, base.y.size, base.z.size], [0.52, 0.018, 0.84], "base/base");
  });
});
