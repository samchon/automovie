import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeShield } from "./AutoMovieArchetypeShield";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Shield part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeShield.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 4.2) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["boss", "edge", "face", "grip", "rim-negative-x", "rim-positive-x", "slung"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("Shield supports strapped forearm site and bound edge torus", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeShield.part({
    kind: "strapped",
    edge: "bound",
    colors: { binding: "#221100" },
  }));
  assert.deepEqual(product.errors, []);
  assert.ok((product.sites ?? []).some(({ id }) => id === "forearm"));
  assert.ok(Object.keys(product.solids ?? {}).some((name) => name.includes("binding")));
});
