import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeWeaponLoop } from "./AutoMovieArchetypeWeaponLoop";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("WeaponLoop part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeWeaponLoop.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.085) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["belt", "mount"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("WeaponLoop supports back sleeve and square section", () => {
  const back = readPartProducts(compiler, AutoMovieArchetypeWeaponLoop.part({ kind: "back" }));
  assert.deepEqual(back.errors, []);
  assert.ok(back.weight !== null && Math.abs(back.weight.mass - 0.35) < 1e-6);

  const square = readPartProducts(compiler, AutoMovieArchetypeWeaponLoop.part({ section: "square" }));
  assert.deepEqual(square.errors, []);
});
