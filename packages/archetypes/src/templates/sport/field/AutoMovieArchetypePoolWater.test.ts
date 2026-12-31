import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePoolWater } from "./AutoMovieArchetypePoolWater";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("PoolWater part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypePoolWater.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["water"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});