import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeDoubleScull } from "./AutoMovieArchetypeDoubleScull";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("DoubleScull declares sliding seats, footplates, articulated sculls and mass", () => {
  const product = read(AutoMovieArchetypeDoubleScull.part());
  for (const station of ["bow", "stroke"] as const) {
    assert.ok(product.controls !== null && `${station}Slide` in product.controls, `${station}Slide`);
    assert.ok(product.sites?.some((site) => site.id === `${station}Seat`), `${station}Seat`);
    for (const side of ["Left", "Right"] as const) {
      for (const suffix of ["Sweep", "Dip", "Feather"] as const) {
        assert.ok(product.controls !== null && `${station}${side}${suffix}` in product.controls, `${station}${side}${suffix}`);
      }
      for (const suffix of ["Foot", "Grip", "Tip"] as const) {
        assert.ok(product.sites?.some((site) => site.id === `${station}${side}${suffix}`), `${station}${side}${suffix}`);
      }
    }
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("DoubleScull responds to length and binds symbolic length", () => {
  const base = read(AutoMovieArchetypeDoubleScull.part());
  const numeric = read(AutoMovieArchetypeDoubleScull.part({ length: 9 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeDoubleScull.part({ length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 9 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("DoubleScull respects mass override and forwards faulty length to the compiler", () => {
  const weighted = read(AutoMovieArchetypeDoubleScull.part({ mass: 36 }));
  assert.ok(Math.abs((weighted.weight?.mass ?? 0) - 36) < 1e-6);
  const bad = readPartProducts(compiler, AutoMovieArchetypeDoubleScull.part({ length: -1 }));
  assert.ok(bad.errors.length > 0, "compiler finding");
});
