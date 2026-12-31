import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeDart } from "./AutoMovieArchetypeDart";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("dart declares stem, barrel, needle and four vanes with grip, tip and tail", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeDart.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.022) < 1e-9);
  assert.ok(product.bounds !== null && Math.abs(product.bounds.size.y - 0.1525) < 1e-4);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["grip", "tail", "tip"]);
});
