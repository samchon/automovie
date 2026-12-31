import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeForestAxe } from "./AutoMovieArchetypeForestAxe";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("forest axe stands on its head with edge and grip", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeForestAxe.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 1.2, "mass");
  assertNear(product.bounds.size.y, 0.635, "length");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["edge", "grip"]);
});

test("forest axe follows a longer handle and reports faulty spans", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeForestAxe.part({ length: 0.75, pollInset: 0.03 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assertNear(product.bounds.size.y, 0.75, "length");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeForestAxe.part({ edge: -0.09 }));
  assert.ok(faulty.errors.length > 0, "negative edge reports a finding");
});
