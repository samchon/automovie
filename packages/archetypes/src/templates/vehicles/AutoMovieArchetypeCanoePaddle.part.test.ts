import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCanoePaddle } from "./AutoMovieArchetypeCanoePaddle";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("CanoePaddle declares its default sites and mass", () => {
  const product = read(AutoMovieArchetypeCanoePaddle.part());
  assert.ok(product.sites?.some(({ id }) => id === "grip"), "published site");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("CanoePaddle responds to bladeLength", () => {
  const base = read(AutoMovieArchetypeCanoePaddle.part());
  const changed = read(AutoMovieArchetypeCanoePaddle.part({ length: 1.6 }));
  const a = base.bounds!;
  const b = changed.bounds!;
  const delta = Math.abs(a.size.x - b.size.x) + Math.abs(a.size.y - b.size.y) + Math.abs(a.size.z - b.size.z);
  assert.ok(delta > 1e-6, "bounds change");
});

test("CanoePaddle binds symbolic bladeLength from its enclosing draw", () => {
  const numeric = read(AutoMovieArchetypeCanoePaddle.part({ length: 1.6 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeCanoePaddle.part({ length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 0.5 } } },
  ));
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("CanoePaddle forwards faulty bladeWidth to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeCanoePaddle.part({ bladeWidth: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});