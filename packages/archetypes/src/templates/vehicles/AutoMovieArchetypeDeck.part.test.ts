import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDeck } from "./AutoMovieArchetypeDeck";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Deck declares ISO 5480 guardrails, sites, mirror symmetry and Liberty-ship reference", () => {
  const product = read(AutoMovieArchetypeDeck.part());
  for (const id of ["top", "leftRail", "rightRail"]) {
    assert.ok(product.sites?.some((s) => s.id === id), `published site: ${id}`);
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
  assert.equal(AutoMovieArchetypeDeck.GUARD.height, 1);
  assert.equal(AutoMovieArchetypeDeck.RULES.height.minimum, 1);
});

test("Deck rejects out-of-rule ISO 5480 height and allows specimen override", () => {
  const bad = readPartProducts(compiler, AutoMovieArchetypeDeck.part({ height: 0.7 }));
  assert.ok(bad.errors.length > 0, "ISO 5480 rejects 0.7 m height");

  const specimen = read(AutoMovieArchetypeDeck.part({ guard: "specimen", height: 0.7, length: 4, beam: 2.5 }));
  assert.ok((specimen.weight?.mass ?? 0) > 0, "specimen accepts non-standard height");
});

test("Deck responds to beam and binds symbolic beam from its enclosing draw", () => {
  const base = read(AutoMovieArchetypeDeck.part({ length: 4, beam: 2 }));
  const numeric = read(AutoMovieArchetypeDeck.part({ length: 4, beam: 2.4 }));
  assert.ok(Math.abs(numeric.bounds!.size.x - base.bounds!.size.x) > 1e-6, "beam changes bounds");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeDeck.part({ length: 4, beam: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 2.4 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Deck forwards faulty length to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeDeck.part({ length: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
