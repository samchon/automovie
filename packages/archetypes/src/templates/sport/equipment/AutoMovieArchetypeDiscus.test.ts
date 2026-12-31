import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeDiscus } from "./AutoMovieArchetypeDiscus";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("discus lies flat with a steel rim and category mass", () => {
  const men = readPartProducts(compiler, AutoMovieArchetypeDiscus.part());
  assert.deepEqual(men.errors, []);
  assert.ok(men.weight !== null && Math.abs(men.weight.mass - 2) < 1e-9);
  assert.ok(men.bounds !== null && Math.abs(men.bounds.min.y) < 1e-6 && Math.abs(men.bounds.max.y - 0.045) < 1e-4);
  assert.deepEqual([...(men.sites ?? []).map(({ id }) => id)].sort(), ["edge", "grip"]);
  const women = readPartProducts(compiler, AutoMovieArchetypeDiscus.part({ kind: "women" }));
  assert.ok(women.weight !== null && Math.abs(women.weight.mass - 1) < 1e-9);
});
