import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePuttingGreen } from "./AutoMovieArchetypePuttingGreen";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("PuttingGreen part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypePuttingGreen.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 1000) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["cup", "green"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});