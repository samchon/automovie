import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeRowboat } from "./AutoMovieArchetypeRowboat";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Rowboat declares its default sites, oar controls and whitehall17 draft reference", () => {
  const product = read(AutoMovieArchetypeRowboat.part());
  assert.ok(product.sites?.some(({ id }) => id === "bow"), "published site");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
  assert.equal(AutoMovieArchetypeRowboat.REFERENCE.measurements.whitehall17.draft, 0.15);
  assert.deepEqual(AutoMovieArchetypeRowboat.CHOICES.model, ["thamesSkiff", "whitehallSkiff", "whitehall17"]);
});

test("Rowboat supports thamesSkiff, whitehallSkiff, whitehall17 and oars:none", () => {
  const thames = read(AutoMovieArchetypeRowboat.part({ model: "thamesSkiff" }));
  const whitehall17 = read(
    AutoMovieArchetypeRowboat.part({
      model: "whitehall17",
      draft: AutoMovieArchetypeRowboat.REFERENCE.measurements.whitehall17.draft,
    }),
  );
  assert.ok(whitehall17.bounds!.size.z > thames.bounds!.size.z, "whitehall17 longer than thamesSkiff");

  const bare = read(AutoMovieArchetypeRowboat.part({ oars: "none" }));
  assert.ok(bare.controls === null || !("leftOarlock" in bare.controls), "no oars when none");
});

test("Rowboat responds to length and binds symbolic length from its enclosing draw", () => {
  const base = read(AutoMovieArchetypeRowboat.part());
  const numeric = read(AutoMovieArchetypeRowboat.part({ length: 4.5 }));
  assert.ok(Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "bounds change");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeRowboat.part({ length: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 4.5 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Rowboat forwards faulty length to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeRowboat.part({ length: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
