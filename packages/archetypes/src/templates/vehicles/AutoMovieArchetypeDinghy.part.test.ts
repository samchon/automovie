import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeDinghy } from "./AutoMovieArchetypeDinghy";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Dinghy declares its default sites and mass", () => {
  const product = read(AutoMovieArchetypeDinghy.part());
  assert.ok(product.sites?.some(({ id }) => id === "helmTop"), "published site");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("Dinghy responds to length", () => {
  const base = read(AutoMovieArchetypeDinghy.part());
  const changed = read(AutoMovieArchetypeDinghy.part({ length: 4 }));
  const a = base.bounds!;
  const b = changed.bounds!;
  const delta = Math.abs(a.size.x - b.size.x) + Math.abs(a.size.y - b.size.y) + Math.abs(a.size.z - b.size.z);
  assert.ok(delta > 1e-6, "bounds change");
});

test("Dinghy binds symbolic length from its enclosing draw", () => {
  const numeric = read(AutoMovieArchetypeDinghy.part({ length: 4 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeDinghy.part({ length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 4 } } },
  ));
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Dinghy forwards faulty length to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeDinghy.part({ length: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});