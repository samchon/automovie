import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypePullingBoat } from "./AutoMovieArchetypePullingBoat";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("PullingBoat declares its default counted thwarts, sites and mass", () => {
  const product = read(AutoMovieArchetypePullingBoat.part());
  assert.ok(product.sites?.some(({ id }) => id === "bow"), "published site");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("PullingBoat supports custom thwarts count and oars:none", () => {
  const three = read(AutoMovieArchetypePullingBoat.part({ thwarts: 3 }));
  assert.ok((three.weight?.mass ?? 0) > 0, "3-thwart mass");
  const bare = read(AutoMovieArchetypePullingBoat.part({ thwarts: 3, oars: "none" }));
  assert.ok((bare.weight?.mass ?? 0) > 0, "un-oared mass");
});

test("PullingBoat responds to length and binds symbolic length from its enclosing draw", () => {
  const base = read(AutoMovieArchetypePullingBoat.part());
  const numeric = read(AutoMovieArchetypePullingBoat.part({ length: 10 }));
  assert.ok(Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "bounds change");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypePullingBoat.part({ length: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 10 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("PullingBoat forwards faulty length to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypePullingBoat.part({ length: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
