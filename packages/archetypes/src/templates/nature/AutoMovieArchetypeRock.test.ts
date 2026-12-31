import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeRock } from "./AutoMovieArchetypeRock";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("rock stands on its base with grip, top and side sites", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeRock.part({ kind: "cobble", diameter: 0.16, densityKgPerM3: 2700 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null && product.weight !== null);
  assertNear(product.bounds.min.y, 0, "base");
  const expectedMass: number = 2700 * Math.PI * 0.08 * 0.08 * 0.112;
  assert.ok(nclose(product.weight.mass, expectedMass, 0.002), "density mass");
  assertNear(product.weight.mass, expectedMass, "density mass");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["grip", "side", "top"]);
});

test("rock cuts seeded irregular stone and reports faulty dimensions", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeRock.part({ kind: "boulder", form: "irregular", outline: "0123456789abcdef", diameter: 0.9, breadth: 0.52, height: 0.45 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(nclose(product.bounds.size.x, 0.9, 1e-4), "diameter");
  assert.ok(nclose(product.bounds.size.y, 0.45, 1e-4), "height");
  assert.ok(nclose(product.bounds.size.z, 0.52, 1e-4), "breadth");
  assertNear(product.bounds.size.x, 0.9, "diameter");
  assertNear(product.bounds.size.y, 0.45, "height");
  assertNear(product.bounds.size.z, 0.52, "breadth");
  const ball = readPartProducts(compiler, AutoMovieArchetypeRock.part({ kind: "cobble", form: "ball", diameter: 0.12 }));
  assert.deepEqual(ball.errors, []);
  const faulty = readPartProducts(compiler, AutoMovieArchetypeRock.part({ diameter: -0.12 }));
  assert.ok(faulty.errors.length > 0, "negative diameter reports a finding");
});
