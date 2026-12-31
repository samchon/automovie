import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBow } from "./AutoMovieArchetypeBow";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Bow part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeBow.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.9) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["grip", "lowerLimb", "nock", "upperLimb"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["string"]);
});

test("Bow supports crossbow cranequin and stirrup spanning variants", () => {
  const cranequin = readPartProducts(compiler, AutoMovieArchetypeBow.part({ kind: "crossbow", spanning: "cranequin" }));
  assert.deepEqual(cranequin.errors, []);
  assert.deepEqual(Object.keys(cranequin.controls ?? {}).sort(), ["crank", "trigger"]);

  const stirrup = readPartProducts(compiler, AutoMovieArchetypeBow.part({ kind: "crossbow", spanning: "stirrup" }));
  assert.deepEqual(stirrup.errors, []);
  assert.deepEqual(Object.keys(stirrup.controls ?? {}).sort(), ["trigger"]);
});

test("Bow wires limbFlex bends and attaches nock to the sliding string leaf", () => {
  const bow = AutoMovieArchetypeBow.part({ limbFlex: 0.14 });
  assert.ok(bow.bends !== undefined && bow.bends.length === 2);
  assert.equal(bow.sites?.nock?.use, "string");
  assert.equal((bow.bends[0] as { readonly bend: { readonly sag?: number } }).bend.sag, 0.14);

  const crossbow = AutoMovieArchetypeBow.part({ kind: "crossbow", limbFlex: 0.08 });
  assert.ok(crossbow.bends !== undefined && crossbow.bends.length === 1);
  assert.equal(crossbow.bends[0]?.part, "prod");
});
