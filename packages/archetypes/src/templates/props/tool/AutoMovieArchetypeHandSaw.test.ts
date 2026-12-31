import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeHandSaw } from "./AutoMovieArchetypeHandSaw";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("hand saw declares its blade and heel handle at reference mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeHandSaw.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 0.425, "mass");
  assertNear(product.bounds.size.y, 0.525, "blade");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["face", "grip"]);
});

test("hand saw follows a longer blade and reports faulty dimensions", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeHandSaw.part({ length: 0.7, blade: 0.6 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assertNear(product.bounds.size.y, 0.6, "longer blade");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeHandSaw.part({ bladeWidth: -0.1 }));
  assert.ok(faulty.errors.length > 0, "negative blade width reports a finding");
});
