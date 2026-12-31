import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeHammer } from "./AutoMovieArchetypeHammer";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("hammer stands on its butt at reference length and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeHammer.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 0.675, "mass");
  assertNear(product.bounds.size.y, 0.3302, "length");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["face", "grip"]);
});

test("hammer follows a longer handle and reports faulty dimensions", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeHammer.part({ length: 0.4, peen: "ball" }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assertNear(product.bounds.size.y, 0.4, "extended length");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeHammer.part({ gripDiameter: -0.03 }));
  assert.ok(faulty.errors.length > 0, "negative grip diameter reports a finding");
});
