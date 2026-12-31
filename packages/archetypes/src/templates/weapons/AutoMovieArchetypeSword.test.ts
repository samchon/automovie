import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSword } from "./AutoMovieArchetypeSword";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Sword part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeSword.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.bounds.min.y < -0.16);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 1.2) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["edge", "falseEdge", "flat", "grip", "tip"]);
  assert.ok(product.ports?.edge !== undefined && product.ports.edge.xyz[0] > 0);
  assert.ok(product.ports?.flat !== undefined && product.ports.flat.xyz[2] > 0);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("Sword supports katana, dagger reverseGrip and measured bladeKg", () => {
  const katana = readPartProducts(compiler, AutoMovieArchetypeSword.part({ kind: "katana", bladeKg: 0.7 }));
  assert.deepEqual(katana.errors, []);
  assert.deepEqual([...(katana.sites ?? []).map(({ id }) => id)].sort(), ["edge", "flat", "grip", "tip"]);

  const dagger = readPartProducts(compiler, AutoMovieArchetypeSword.part({ kind: "dagger" }));
  assert.deepEqual(dagger.errors, []);
  assert.ok((dagger.sites ?? []).some(({ id }) => id === "reverseGrip"));
});

test("Sword resolves model presets before falling back to kind defaults", () => {
  const regent = AutoMovieArchetypeSword.part({ kind: "longsword", model: "regent" });
  assert.equal(regent.totalKg, 1.59);
  const blade = regent.uses.blade?.part;
  assert.ok(blade !== undefined && blade.type === "leaf" && blade.element.shape.type === "box");
  assert.equal(blade.element.shape.height, 0.94);

  const trooper = AutoMovieArchetypeSword.part({ kind: "sabre", model: "trooper" });
  assert.equal(trooper.totalKg, 0.96);
});
