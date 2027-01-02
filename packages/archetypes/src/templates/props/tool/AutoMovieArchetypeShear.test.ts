import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeShear } from "./AutoMovieArchetypeShear";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("shear ring handle declares a grip and base port", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeShear.ringHandle({ ringBore: 0.02, rimWidth: 0.004 }));
  assert.deepEqual(product.errors, []);
  assert.ok((product.sites ?? []).some(({ id }) => id === "grip"));
  assert.ok(product.ports !== null && "base" in product.ports);
});

test("shear blade declares cut edge, tip and handle mount", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeShear.blade({ bladeLength: 0.07, bladeWidth: 0.015, thickness: 0.003, shankLength: 0.06, handleOffset: 0.02, pivotSide: "top" }));
  assert.deepEqual(product.errors, []);
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["cutEdge", "tip"]);
  assert.ok(product.ports !== null && "handleMount" in product.ports);
});

test("shear joins two blades and rings on a pivot and reports faults", () => {
  const params = { bladeLength: 0.07, bladeWidth: 0.015, thickness: 0.003, shankLength: 0.06, ringBore: 0.02, rimWidth: 0.004, opening: 30, kg: 0.08 };
  const product = readPartProducts(compiler, AutoMovieArchetypeShear.part(params));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.controls !== null && product.controls.pivot === 0);
  assert.ok(Math.abs(product.weight.mass - 0.08) <= 1e-12, `mass ${product.weight.mass}`);
  assert.ok(["cutEdge", "tip", "fingerRing", "thumbRing"].every((id) => (product.sites ?? []).some((site) => site.id === id)));
  const opened = readPartProducts(compiler, AutoMovieArchetypeShear.part(params), { pivot: 30 });
  assert.deepEqual(opened.errors, []);
  const faulty = readPartProducts(compiler, AutoMovieArchetypeShear.part({ ...params, bladeWidth: -0.015 }));
  assert.ok(faulty.errors.length > 0, "negative blade width reports a finding");
});
