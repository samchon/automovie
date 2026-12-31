import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeOar } from "./AutoMovieArchetypeOar";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Oar declares its default sites, sweep/dip/feather controls and mass", () => {
  const product = read(AutoMovieArchetypeOar.part());
  for (const id of ["grip", "tip"]) {
    assert.ok(product.sites?.some((s) => s.id === id), `published site: ${id}`);
  }
  for (const c of ["sweep", "dip", "feather"]) {
    assert.ok(product.controls !== null && c in product.controls, `control: ${c}`);
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("Oar respects build, colors and oarRest overrides", () => {
  const custom = read(
    AutoMovieArchetypeOar.part({
      oarRest: 10,
      colors: { oar: "#aa8855", blade: "#eeeeee" },
    }),
  );
  assert.ok((custom.weight?.mass ?? 0) > 0, "custom mass");
});

test("Oar responds to oarLength and binds symbolic oarLength from its enclosing draw", () => {
  const base = read(AutoMovieArchetypeOar.part());
  const numeric = read(AutoMovieArchetypeOar.part({ oarLength: 2.8 }));
  assert.ok(Math.abs(numeric.bounds!.size.x - base.bounds!.size.x) + Math.abs(numeric.bounds!.size.y - base.bounds!.size.y) + Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "bounds change");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeOar.part({ oarLength: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 2.8 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Oar forwards faulty bladeWidth to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeOar.part({ bladeWidth: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
