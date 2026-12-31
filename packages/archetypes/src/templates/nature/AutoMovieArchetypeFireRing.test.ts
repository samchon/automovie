import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeFireRing } from "./AutoMovieArchetypeFireRing";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("fire ring stands on its wall with edge and clear fire sites", () => {
  for (const plates of [undefined, 8] as const) {
    const product = readPartProducts(compiler, AutoMovieArchetypeFireRing.part({ plates }));
    assert.deepEqual(product.errors, []);
    assert.ok(product.weight !== null && product.bounds !== null);
    assertNear(product.weight.mass, 42 * 0.45359237, "mass");
    assertNear(product.bounds.size.y, 8 * 0.0254, "height");
    assertNear(product.bounds.size.z, 30 * 0.0254, "diameter");
    assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["edge", "fire"]);
  }
});

test("fire ring accepts modelled sizes and reports faulty dimensions", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeFireRing.part({ diameter: 0.8, height: 0.12, wall: 0.02, plates: 8, massKg: 17, color: "#704725", material: "iron" }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null);
  assertNear(product.weight.mass, 17, "specimen mass");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeFireRing.part({ diameter: -0.8 }));
  assert.ok(faulty.errors.length > 0, "negative diameter reports a finding");
  const thick = readPartProducts(compiler, AutoMovieArchetypeFireRing.part({ diameter: 1.2, height: 0.35, wall: 0.61, plates: 6, massKg: 60 }));
  assert.ok(thick.errors.length > 0, "wall thicker than radius reports a finding");
});
