import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeShavingRazor } from "./AutoMovieArchetypeShavingRazor";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("shaving razor declares handle, cartridge, grip and face at model mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeShavingRazor.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null && product.controls !== null);
  assertNear(product.weight.mass, 0.035, "mass");
  assertNear(product.bounds.size.z, 5.4 * 0.0254, "length");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["face", "grip"]);
  assert.ok(typeof product.controls.pivot === "number");
});

test("shaving razor selects another model and reports faulty sizes", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeShavingRazor.part({ model: "edwinJagger", pivot: 30 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 0.087, "model mass");
  assertNear(product.bounds.size.z, 0.129, "model length");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeShavingRazor.part({ width: -0.014 }));
  assert.ok(faulty.errors.length > 0, "negative width reports a finding");
});

test("shaving razor reserves the measured model mass for the stock cartridge", () => {
  const build = { bladeField: 0.6 };
  const custom = AutoMovieArchetypeShavingRazor.part({ build });
  assert.equal(custom.totalKg, undefined);
  const weighed = readPartProducts(compiler, AutoMovieArchetypeShavingRazor.part({ build, kg: 0.042 }));
  assert.deepEqual(weighed.errors, []);
  assert.ok(weighed.weight);
  assertNear(weighed.weight.mass, 0.042, "measured custom razor");
});

test("shaving razor wires pivot to a real hinge and forwards supplied handle grip", () => {
  const razor = AutoMovieArchetypeShavingRazor.part({ pivot: 35 });
  assert.ok(razor.controls && "joint" in razor.controls.pivot!);
  assert.equal(razor.joins.pivot?.type, "hinge");
  const custom = AutoMovieArchetypeShavingRazor.part({
    handle: {
      type: "leaf",
      element: { shape: { type: "box", width: 0.014, height: 0.12, depth: 0.014 }, material: "plastic", weight: { type: "measured", kg: 0.02 } },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
      sites: { grip: { frame: { xyz: [0, 0.06, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    },
  });
  assert.equal(custom.sites?.grip?.use, "handle");
});
