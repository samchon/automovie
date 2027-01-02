import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeRickshaw } from "./AutoMovieArchetypeRickshaw";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Rickshaw declares seat, footboard, hand shaft grips, coupling and rolling wheels", () => {
  const product = read(AutoMovieArchetypeRickshaw.part());
  for (const id of ["seat", "footboard", "leftGrip", "rightGrip", "coupling"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  for (const id of ["leftSpin", "rightSpin"]) {
    assert.ok(product.controls !== null && id in product.controls, `control ${id}`);
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("Rickshaw supports folding hood option", () => {
  const product = read(AutoMovieArchetypeRickshaw.part({ hood: { height: 0.65, radius: 0.55, cover: 120 } }));
  assert.ok(product.controls !== null && "hood" in product.controls, "hood control");
  assert.ok(product.controls !== null && "hoodFold" in product.controls, "hoodFold control");
  assert.ok(product.ports?.hoodEdge, "hoodEdge port");
});

test("Rickshaw responds to floorDepth and binds symbolic floorDepth", () => {
  const base = read(AutoMovieArchetypeRickshaw.part());
  const numeric = read(AutoMovieArchetypeRickshaw.part({ floorDepth: 1.4 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeRickshaw.part({ floorDepth: { dimension: "outer" } }),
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

test("Rickshaw forwards faulty floorDepth and spoke count to the compiler", () => {
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeRickshaw.part({ floorDepth: -1 })).errors.length > 0);
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeRickshaw.part({ spokes: 2 })).errors.length > 0);
});
