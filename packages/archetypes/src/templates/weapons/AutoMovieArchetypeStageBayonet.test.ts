import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeStageBayonet } from "./AutoMovieArchetypeStageBayonet";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("StageBayonet part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeStageBayonet.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.12) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["grip", "mount", "tip"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("StageBayonet builds a triangular blade extrusion from width/back/ridge and socket slot", () => {
  const bayonet = AutoMovieArchetypeStageBayonet.part({
    width: 0.024,
    back: 0.01,
    ridge: 0.016,
    slot: 0.005,
  });
  const blade = bayonet.uses.blade?.part;
  assert.ok(blade !== undefined && blade.type === "leaf" && blade.element.shape.type === "extrusion");
  assert.equal(blade.element.shape.outer.length, 3);
  assert.ok(bayonet.uses.socketSlot !== undefined);
});
