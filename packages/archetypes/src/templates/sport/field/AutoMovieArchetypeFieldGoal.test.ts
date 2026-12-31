import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeFieldGoal } from "./AutoMovieArchetypeFieldGoal";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("FieldGoal declares posts, crossbar, stays, netting and BANDS", () => {
  assert.ok(AutoMovieArchetypeFieldGoal.BANDS.footballGoal.width !== undefined);
  assert.ok(AutoMovieArchetypeFieldGoal.BANDS.handballGoal.bar !== undefined);
  const product = readPartProducts(compiler, AutoMovieArchetypeFieldGoal.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 100) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["crossbar", "leftPost", "mouth", "rightPost"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("FieldGoal supports square section, pocket omission, hemEdges and fault reporting", () => {
  const withHems = readPartProducts(compiler, AutoMovieArchetypeFieldGoal.part({
    kind: "iceHockeyGoal",
    section: "square",
    hemEdges: true,
    bar: 0.06,
  }));
  assert.deepEqual(withHems.errors, []);
  assert.ok(withHems.weight !== null && Math.abs(withHems.weight.mass - 30) < 1e-6);
  assert.ok(withHems.bounds !== null && Math.abs(withHems.bounds.max.y - (1.22 + 0.06)) < 1e-3);
  const hemIds = (withHems.sites ?? []).map(({ id }) => id);
  for (const id of ["hemCrossbar", "hemCrest", "hemFoot", "hemPostLeft", "hemPostRight", "hemTopLeft", "hemTopRight", "hemRearLeft", "hemRearRight", "hemSideLeft", "hemSideRight"]) {
    assert.ok(hemIds.includes(id), `expected site ${id}`);
  }

  const frameless = readPartProducts(compiler, AutoMovieArchetypeFieldGoal.part({ pocket: null, hemEdges: true }));
  assert.deepEqual(frameless.errors, []);
  assert.ok(!(frameless.sites ?? []).some(({ id }) => id === "hemCrossbar"));

  const faulty = readPartProducts(compiler, AutoMovieArchetypeFieldGoal.part({ width: -1 }));
  assert.ok(faulty.errors.length > 0);
});
