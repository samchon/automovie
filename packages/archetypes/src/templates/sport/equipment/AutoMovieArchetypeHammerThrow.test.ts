import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeHammerThrow } from "./AutoMovieArchetypeHammerThrow";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("throwing hammer stands on its head with a grip at the top", () => {
  const men = readPartProducts(compiler, AutoMovieArchetypeHammerThrow.part());
  assert.deepEqual(men.errors, []);
  assert.ok(men.weight !== null && Math.abs(men.weight.mass - 7.26) < 1e-9);
  assert.deepEqual([...(men.sites ?? []).map(({ id }) => id)].sort(), ["grip", "head", "tip"]);
  const women = readPartProducts(compiler, AutoMovieArchetypeHammerThrow.part({ kind: "women" }));
  assert.ok(women.weight !== null && Math.abs(women.weight.mass - 4) < 1e-9);
});
