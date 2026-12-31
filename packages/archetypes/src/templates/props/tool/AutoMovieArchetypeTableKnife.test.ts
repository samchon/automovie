import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeTableKnife } from "./AutoMovieArchetypeTableKnife";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("table knife declares its handle and blade at recorded model mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeTableKnife.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 0.06, "mass");
  assertNear(product.bounds.size.y, 0.225, "length");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["face", "grip", "tip"]);
});

test("table knife selects another model and reports faulty sizes", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeTableKnife.part({ model: "robertWelch" }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 0.13, "model mass");
  assertNear(product.bounds.size.y, 0.246, "model length");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeTableKnife.part({ bladeWidth: -0.02 }));
  assert.ok(faulty.errors.length > 0, "negative blade width reports a finding");
});
