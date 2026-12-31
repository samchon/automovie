import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePoolEdge } from "./AutoMovieArchetypePoolEdge";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("PoolEdge declares wall, ledge, sites, BANDS and mass", () => {
  assert.ok(AutoMovieArchetypePoolEdge.BANDS.width !== undefined);
  assert.ok(AutoMovieArchetypePoolEdge.BANDS.slope !== undefined);
  const product = readPartProducts(compiler, AutoMovieArchetypePoolEdge.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 3050) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["deckFace", "edge", "restEdge", "top", "wall", "water"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("PoolEdge tilts starting platform top and sites by authored slope", () => {
  const flat = readPartProducts(compiler, AutoMovieArchetypePoolEdge.part({
    platform: true,
    platformHeight: 0.7,
    freeboard: 0.3,
    slab: 0.04,
    slope: 0,
  }));
  assert.deepEqual(flat.errors, []);
  assert.ok(flat.bounds !== null && Math.abs(flat.bounds.max.y - 0.4) < 1e-3);
  assert.ok((flat.sites ?? []).some(({ id }) => id === "platform"));
  assert.ok((flat.sites ?? []).some(({ id }) => id === "face"));
  assert.ok((flat.sites ?? []).some(({ id }) => id === "backstrokeGrip"));

  const sloped = readPartProducts(compiler, AutoMovieArchetypePoolEdge.part({
    platform: true,
    platformHeight: 0.7,
    freeboard: 0.3,
    slab: 0.04,
    slope: 8,
  }));
  assert.deepEqual(sloped.errors, []);
  assert.ok(sloped.bounds !== null && flat.bounds !== null && sloped.bounds.max.y > flat.bounds.max.y);
});
