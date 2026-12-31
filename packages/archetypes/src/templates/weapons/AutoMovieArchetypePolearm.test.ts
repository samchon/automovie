import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePolearm } from "./AutoMovieArchetypePolearm";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Polearm part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypePolearm.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 1.93) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["butt", "point", "shaftGrip", "tip"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("Polearm supports staff, lance grip and measured headMass", () => {
  const staff = readPartProducts(compiler, AutoMovieArchetypePolearm.part({ kind: "staff" }));
  assert.deepEqual(staff.errors, []);
  assert.ok(staff.weight !== null && Math.abs(staff.weight.mass - 1.4) < 1e-6);

  const lance = readPartProducts(compiler, AutoMovieArchetypePolearm.part({ kind: "lance", headMass: 0.6, kg: 2.4 }));
  assert.deepEqual(lance.errors, []);
  assert.ok(lance.weight !== null && Math.abs(lance.weight.mass - 2.4) < 1e-6);
  assert.ok((lance.sites ?? []).some(({ id }) => id === "grip"));
});
