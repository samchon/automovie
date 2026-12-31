import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLugWrench } from "./AutoMovieArchetypeLugWrench";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.ports?.drive, "drive port");
  assert.ok(product.ports?.grip, "grip port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("LugWrench delegates to WheelService.partWrench with hex socket and mass", () => {
  const product = read(AutoMovieArchetypeLugWrench.part());
  for (const id of ["drive", "grip"]) {
    assert.ok(product.sites?.some((s) => s.id === id), `published site: ${id}`);
  }
  assert.ok(Math.abs((product.weight?.mass ?? 0) - AutoMovieArchetypeLugWrench.REFERENCE.mass) < 1e-6, "mass");
});

test("LugWrench responds to barLength and binds symbolic barLength from its enclosing draw", () => {
  const base = read(AutoMovieArchetypeLugWrench.part());
  const numeric = read(AutoMovieArchetypeLugWrench.part({ barLength: 0.35 }));
  assert.ok(Math.abs(numeric.bounds!.size.y - base.bounds!.size.y) > 1e-6, "barLength changes bounds");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeLugWrench.part({ barLength: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 0.35 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("LugWrench forwards faulty barLength to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeLugWrench.part({ barLength: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
