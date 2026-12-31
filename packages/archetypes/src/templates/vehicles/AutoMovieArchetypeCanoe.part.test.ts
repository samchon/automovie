import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCanoe } from "./AutoMovieArchetypeCanoe";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Canoe declares its default sites, models and mass", () => {
  const product = read(AutoMovieArchetypeCanoe.part());
  for (const id of ["bow", "stern", "thwart0", "thwart1"]) {
    assert.ok(product.sites?.some((s) => s.id === id), `published site: ${id}`);
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
  assert.deepEqual(AutoMovieArchetypeCanoe.CHOICES.model, [
    "prospector16",
    "discovery169",
    "spiritII",
    "minnesotaII",
  ]);
});

test("Canoe supports prospector16 layups and all published hulls", () => {
  const heavy = read(AutoMovieArchetypeCanoe.part({ model: "prospector16", layup: "fiberglass" }));
  const light = read(AutoMovieArchetypeCanoe.part({ model: "prospector16", layup: "aramidLite" }));
  assert.ok((heavy.weight?.mass ?? 0) > (light.weight?.mass ?? 0), "fiberglass heavier than aramidLite");
  read(AutoMovieArchetypeCanoe.part({ model: "discovery169", layup: "polyethylene" }));
  read(AutoMovieArchetypeCanoe.part({ model: "spiritII", layup: "flexCore" }));
  read(AutoMovieArchetypeCanoe.part({ model: "minnesotaII", layup: "superLite" }));
});

test("Canoe responds to length and binds symbolic length from its enclosing draw", () => {
  const base = read(AutoMovieArchetypeCanoe.part());
  const numeric = read(AutoMovieArchetypeCanoe.part({ length: 4.5 }));
  assert.ok(Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "bounds change");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeCanoe.part({ length: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 4.5 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Canoe forwards faulty length to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeCanoe.part({ length: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
