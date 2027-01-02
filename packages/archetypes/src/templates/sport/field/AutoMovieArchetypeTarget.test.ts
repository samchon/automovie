import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeTarget } from "./AutoMovieArchetypeTarget";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Target dartboard declares six scoring rings, 20 alternating sectors, surround and bent wire numbers", () => {
  assert.equal(AutoMovieArchetypeTarget.FORMS.dartboard.rings.length, 6);
  const part = AutoMovieArchetypeTarget.part();
  assert.ok(part.draw?.distinctLabels !== undefined);

  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 4.99) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["face"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);

  const solidNames = Object.keys(product.solids ?? {});
  assert.ok(solidNames.some((n) => n.includes("surround")));
  assert.ok(solidNames.some((n) => n.includes("ring3s0")));
  assert.ok(solidNames.some((n) => n.includes("ring6s19")));
  const lookNames = Object.keys(product.looks ?? {});
  assert.ok(lookNames.some((n) => n.includes("digit2")));
  assert.ok(lookNames.some((n) => n.includes("digit0")));
});

test("Target archery declares five concentric rings, wooden stand legs, crossbar, back leg and ledge", () => {
  assert.equal(AutoMovieArchetypeTarget.FORMS.archery.rings.length, 5);
  const product = readPartProducts(compiler, AutoMovieArchetypeTarget.part({ kind: "archery", massKg: 18 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 18) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["face"]);

  const solidNames = Object.keys(product.solids ?? {});
  for (const piece of ["ring1", "ring5", "legLeft", "legRight", "crossbar", "legBack", "ledge"]) {
    assert.ok(solidNames.some((name) => name.includes(piece)), `missing ${piece}`);
  }
});

test("Target rejects odd sector count on two-color rings", () => {
  const faulty = readPartProducts(compiler, AutoMovieArchetypeTarget.part({
    form: { sectors: 19 },
  }));
  assert.ok(faulty.errors.length > 0);
});
