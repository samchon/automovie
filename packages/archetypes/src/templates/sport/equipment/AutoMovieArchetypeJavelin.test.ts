import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeJavelin } from "./AutoMovieArchetypeJavelin";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("javelin stands on its point with a cord grip at balance and category mass", () => {
  const men = readPartProducts(compiler, AutoMovieArchetypeJavelin.part());
  assert.deepEqual(men.errors, []);
  assert.ok(men.weight !== null && Math.abs(men.weight.mass - 0.8) < 1e-9);
  assert.ok(men.bounds !== null && Math.abs(men.bounds.size.y - 2.65) < 1e-6);
  assert.deepEqual([...(men.sites ?? []).map(({ id }) => id)].sort(), ["grip", "tip"]);
  const women = readPartProducts(compiler, AutoMovieArchetypeJavelin.part({ kind: "women" }));
  assert.ok(women.weight !== null && Math.abs(women.weight.mass - 0.6) < 1e-9);
});
