import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePell } from "./AutoMovieArchetypePell";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Pell part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypePell.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(Math.abs(product.bounds.size.x - product.bounds.size.z) < 1e-6);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 43) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["target", "top"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("Pell supports ground footing extending below y = 0", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypePell.part({ footing: "ground", kg: 50 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null && product.bounds.min.y < 0);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 50) < 1e-6);
});
