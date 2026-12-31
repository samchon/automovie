import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeRailPlatform } from "./AutoMovieArchetypeRailPlatform";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("RailPlatform declares its default sites, exact BUILD constants and concrete mass", () => {
  const product = read(AutoMovieArchetypeRailPlatform.part());
  for (const id of ["platform", "platformEdge"]) {
    assert.ok(product.sites?.some((s) => s.id === id), `published site: ${id}`);
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
  assert.ok(Math.abs(AutoMovieArchetypeRailPlatform.BUILD.height - 40 * 0.0254) < 1e-9, "40 in height");
  assert.ok(Math.abs(AutoMovieArchetypeRailPlatform.BUILD.length - 75 * 0.3048) < 1e-9, "75 ft length");
  assert.ok(Math.abs(AutoMovieArchetypeRailPlatform.BUILD.depth - 11 * 0.3048) < 1e-9, "11 ft width");
});

test("RailPlatform responds to length and binds symbolic length from its enclosing draw", () => {
  const base = read(AutoMovieArchetypeRailPlatform.part());
  const numeric = read(AutoMovieArchetypeRailPlatform.part({ length: 25 }));
  assert.ok(Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "length changes bounds");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeRailPlatform.part({ length: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 25 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("RailPlatform forwards faulty length to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeRailPlatform.part({ length: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
