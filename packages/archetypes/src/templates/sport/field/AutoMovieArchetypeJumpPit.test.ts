import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeJumpPit } from "./AutoMovieArchetypeJumpPit";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("JumpPit part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeJumpPit.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["board", "sand"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});