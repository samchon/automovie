import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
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

test("CanoePaddle declares lofted blade halves, shaft, T-grip sites and mass", () => {
  const product = read(AutoMovieArchetypeCanoePaddle.part());
  for (const id of ["shaft", "shaftGrip", "grip", "tip"]) {
    assert.ok(product.sites?.some((s) => s.id === id), `published site: ${id}`);
  }
  assert.ok(Math.abs((product.weight?.mass ?? 0) - 0.68) < 1e-6, "56-inch paddle mass");
});

test("CanoePaddle responds to length and binds symbolic length from its enclosing draw", () => {
  const base = read(AutoMovieArchetypeCanoePaddle.part());
  const numeric = read(AutoMovieArchetypeCanoePaddle.part({ length: 1.6 }));
  assert.ok(Math.abs(numeric.bounds!.size.x - base.bounds!.size.x) > 1e-6, "length changes bounds");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeCanoePaddle.part({ length: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 1.6 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("CanoePaddle forwards faulty bladeWidth to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeCanoePaddle.part({ bladeWidth: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
