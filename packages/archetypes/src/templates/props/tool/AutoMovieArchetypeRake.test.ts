import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeRake } from "./AutoMovieArchetypeRake";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test.each([
  ["rake", 1.1, 0.5, 1.6],
  ["hoe", 1, 0.16, 1.4],
] as const)("rake declares its %s at reference size and mass", (kind, kg, width, length) => {
  const product = readPartProducts(compiler, AutoMovieArchetypeRake.part({ kind }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, kg, "mass");
  assertNear(product.bounds.size.x, width, "width");
  assertNear(product.bounds.size.y, length, "height");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["face", "grip"]);
});

test("rake refuses non-whole tine counts and reports faulty spans", () => {
  const invalid = readPartProducts(compiler, AutoMovieArchetypeRake.part({ tines: 2.5 }));
  assert.ok(invalid.errors.length > 0, "fractional tines report a finding");
  assert.ok(invalid.sites !== null && invalid.sites.every(({ id }) => id !== "face"), "no working face");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeRake.part({ width: -0.5 }));
  assert.ok(faulty.errors.length > 0, "negative width reports a finding");
});
