import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeWaterPoloBall } from "./AutoMovieArchetypeWaterPoloBall";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("water polo ball declares a measured sphere resting on its lowest point", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeWaterPoloBall.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.425) < 1e-9);
  assert.ok(product.bounds !== null && Math.abs(product.bounds.min.y) < 1e-9);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["grip", "top"]);
});

test("water polo ball honors the women's circumference and authored mass and colour", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeWaterPoloBall.part({
    game: "women",
    circumference: Math.PI * 0.21,
    massKg: 0.42,
    material: "leather",
    color: "#124563",
  }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.42) < 1e-9);
  assert.ok(product.bounds !== null && Math.abs(product.bounds.size.x - 0.21) < 1e-9);
  assert.ok(Object.values(product.solids ?? {}).flat().some(({ material }) => material === "leather"));
  assert.equal(Object.values(product.looks ?? {})[0]?.color, "#124563");
});

test("water polo ball reports invalid negative mass and circumference", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeWaterPoloBall.part({
    circumference: -0.5,
    massKg: -0.1,
  }));
  assert.ok(product.errors.length > 0);
});
