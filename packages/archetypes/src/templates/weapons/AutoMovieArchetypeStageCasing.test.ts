import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeStageCasing } from "./AutoMovieArchetypeStageCasing";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("StageCasing part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeStageCasing.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.013) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["grip", "mouth"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("StageCasing incorporates shoulder diameter and rim lip into tube stations", () => {
  const casing = AutoMovieArchetypeStageCasing.part({
    diameter: 0.012,
    shoulder: 0.0108,
    lip: 0.0008,
  });
  const body = casing.uses.body?.part;
  assert.ok(body !== undefined && body.type === "leaf" && body.element.shape.type === "tube");
  assert.equal(body.element.shape.stations.length, 4);
  const rim = casing.uses.rim?.part;
  assert.ok(rim !== undefined && rim.type === "leaf" && rim.element.shape.type === "tube");
  assert.ok(JSON.stringify(rim.element.shape.stations).includes("0.0008"));
});
