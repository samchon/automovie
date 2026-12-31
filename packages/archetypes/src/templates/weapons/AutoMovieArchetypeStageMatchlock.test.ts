import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeStageMatchlock } from "./AutoMovieArchetypeStageMatchlock";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("StageMatchlock part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeStageMatchlock.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 4.5) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["butt", "cock", "foreEnd", "grip", "match", "mouth", "pan", "serpentine", "slingFront", "slingRear", "trigger", "triggerFace"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["cock", "trigger"]);
});

test("StageMatchlock adds match and jaw when lock options are provided", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeStageMatchlock.part({
    lock: { pan: { width: 0.02 } },
  }));
  assert.deepEqual(product.errors, []);
  assert.ok((product.sites ?? []).some(({ id }) => id === "jaw"));
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["cock", "trigger"]);
});

test("StageMatchlock forwards build and lock dimension overrides into barrel, pan, serpentine and match", () => {
  const gun = AutoMovieArchetypeStageMatchlock.part({
    build: { radius: 0.016, triggerTravel: 0.009 },
    lock: { serpentine: 0.09, pan: { width: 0.03, height: 0.01, depth: 0.04 }, cord: 0.005, tail: 0.07, cock: 55 },
  });
  const barrel = gun.uses.barrel?.part;
  assert.ok(barrel !== undefined && barrel.type === "leaf" && barrel.element.shape.type === "tube");
  assert.equal(barrel.element.shape.stations[0]?.outer, 0.016);
  const pan = gun.uses.pan?.part;
  assert.ok(pan !== undefined && pan.type === "leaf" && pan.element.shape.type === "box");
  assert.equal(pan.element.shape.width, 0.03);
  assert.ok(gun.uses.match !== undefined);
});
