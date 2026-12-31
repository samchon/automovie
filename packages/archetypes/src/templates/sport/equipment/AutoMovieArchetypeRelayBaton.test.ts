import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeRelayBaton } from "./AutoMovieArchetypeRelayBaton";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("relay baton declares a hollow tube with grip and end sites", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeRelayBaton.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.05) < 1e-9);
  assert.ok(product.bounds !== null);
  assert.ok(Math.abs(product.bounds.size.y - 0.3) < 1e-9);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["back", "backTip", "front", "frontTip", "grip"]);
});
