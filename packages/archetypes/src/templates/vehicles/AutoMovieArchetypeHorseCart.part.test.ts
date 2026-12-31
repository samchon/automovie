import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeHorseCart } from "./AutoMovieArchetypeHorseCart";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("HorseCart declares seat, footboard, harness traces, line grips and rolling wheels", () => {
  const product = read(AutoMovieArchetypeHorseCart.part());
  for (const id of ["seat", "footboard", "coupling", "leftTrace", "rightTrace", "leftLineGrip", "rightLineGrip"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  for (const id of ["leftSpin", "rightSpin"]) {
    assert.ok(product.controls?.[id], `control ${id}`);
    assert.ok(product.ports?.[`${id}Mark`], `${id}Mark`);
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("HorseCart supports dennettGig model preset", () => {
  const product = read(AutoMovieArchetypeHorseCart.part({ model: "dennettGig" }));
  assert.ok(product.sites?.some((site) => site.id === "seat"), "seat");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("HorseCart responds to floorDepth and binds symbolic floorDepth", () => {
  const base = read(AutoMovieArchetypeHorseCart.part());
  const numeric = read(AutoMovieArchetypeHorseCart.part({ floorDepth: 1.4 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeHorseCart.part({ floorDepth: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 1.4 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("HorseCart forwards faulty floorDepth and spoke count to the compiler", () => {
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeHorseCart.part({ floorDepth: -1 })).errors.length > 0);
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeHorseCart.part({ spokes: 2 })).errors.length > 0);
});
