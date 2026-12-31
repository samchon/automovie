import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeWeaponRack } from "./AutoMovieArchetypeWeaponRack";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("WeaponRack part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeWeaponRack.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 14) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["rail1", "rail2", "rail3", "rail4", "rail5", "rail6", "slot1", "slot2", "slot3", "slot4", "slot5", "slot6"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});