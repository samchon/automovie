import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeKayak } from "./AutoMovieArchetypeKayak";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Kayak declares lofted hull, coaming, seat, sliding footbraces and Pungo 120 mass", () => {
  const product = read(AutoMovieArchetypeKayak.part());
  for (const id of ["seat", "leftFoot", "rightFoot"]) {
    assert.ok(product.sites?.some((s) => s.id === id), `site: ${id}`);
  }
  for (const c of ["leftFootSlide", "rightFootSlide"]) {
    assert.ok(product.controls !== null && c in product.controls, `control: ${c}`);
  }
  assert.ok(Math.abs((product.weight?.mass ?? 0) - 22) < 1e-6, "Pungo 120 mass");
});

test("Kayak responds to length and binds symbolic beam from its enclosing draw", () => {
  const base = read(AutoMovieArchetypeKayak.part());
  const numeric = read(AutoMovieArchetypeKayak.part({ length: 4.2 }));
  assert.ok(Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "length changes bounds");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeKayak.part({ beam: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 0.8 } },
    }),
  );
  assert.ok((symbolic.weight?.mass ?? 0) > 0, "symbolic beam compiles");
});

test("Kayak forwards faulty beam to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeKayak.part({ beam: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
