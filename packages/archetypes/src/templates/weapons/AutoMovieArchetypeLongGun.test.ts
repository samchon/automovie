import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeLongGun } from "./AutoMovieArchetypeLongGun";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("LongGun part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeLongGun.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 3.13) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["action", "butt", "chamber", "ejection", "foreEnd", "frontSight", "grip", "mouth", "sight", "stock", "trigger", "triggerFace"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["action", "stock", "stockRelease", "trigger"]);
});

test("LongGun applies model presets and separates feature sites across variants", () => {
  const shortLand = AutoMovieArchetypeLongGun.part({ kind: "musket", model: "shortLand" });
  assert.ok(JSON.stringify(shortLand).includes("1.068"));

  const m1903 = readPartProducts(compiler, AutoMovieArchetypeLongGun.part({ kind: "rifle", model: "m1903" }));
  assert.deepEqual(m1903.errors, []);
  assert.ok(m1903.ports?.bolt !== undefined && m1903.ports?.magazine !== undefined);
  assert.notDeepEqual(m1903.ports.bolt.xyz, m1903.ports.magazine.xyz);

  const lever = readPartProducts(compiler, AutoMovieArchetypeLongGun.part({ kind: "leverAction" }));
  assert.deepEqual(lever.errors, []);
  assert.ok(lever.ports?.hammer !== undefined && lever.ports?.lever !== undefined);
  assert.notDeepEqual(lever.ports.hammer.xyz, lever.ports.lever.xyz);
});

test("trigger face stays three millimetres in front of the moving trigger", () => {
  readObjects({ gun: AutoMovieArchetypeLongGun.part() }, ({ site }) => {
    const rest = site("gun", "trigger").at;
    for (const trigger of [0, 0.003, 0.006, 0]) {
      const center = site("gun", "trigger", { trigger }).at;
      const face = site("gun", "triggerFace", { trigger }).at;
      assert.ok(Math.abs(center[1] - rest[1] - trigger) < 1e-9);
      assert.ok(Math.abs(face[2] - center[2] - 0.003) < 1e-9);
      assert.ok(Math.abs(face[1] - center[1]) < 1e-9);
    }
  });
});
