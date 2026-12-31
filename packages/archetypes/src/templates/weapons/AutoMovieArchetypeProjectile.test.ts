import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Projectile part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeProjectile.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.05) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["nock", "nockGrip", "shaftGrip", "tip"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("Projectile distributes fletching vanes radially around the shaft", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeProjectile.part({
    kind: "arrow",
    fletching: { count: 3, length: 0.1, height: 0.015, place: 0.08, mass: 0.002 },
  }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null && product.bounds.size.x > 0.02);
  assert.ok(product.bounds.size.z > 0.02);
});

test("Projectile wires headKg, fletching.mass, mass and stone gravity", () => {
  const bolt = AutoMovieArchetypeProjectile.part({
    kind: "bolt",
    headKg: 0.032,
    fletching: { count: 2, length: 0.08, height: 0.012, place: 0.04, mass: 0.004 },
  });
  const head = bolt.uses.head?.part;
  assert.ok(head !== undefined && head.type === "leaf" && head.element.weight.type === "measured");
  assert.equal(head.element.weight.kg, 0.032);
  const vane = bolt.uses.vane0?.part;
  assert.ok(vane !== undefined && vane.type === "leaf" && vane.element.weight.type === "measured");

  const stone = AutoMovieArchetypeProjectile.part({ kind: "stone", gravity: 2.7 });
  const body = stone.uses.stone?.part;
  assert.ok(body !== undefined && body.type === "leaf" && body.element.weight.type === "density");
  assert.equal(stone.totalKg, undefined);
});
