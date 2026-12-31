import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeFishingRod } from "./AutoMovieArchetypeFishingRod";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("fishing rod stands on its butt with grip, tip and bend control", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeFishingRod.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null && product.controls !== null);
  assertNear(product.weight.mass, 0.131, "mass");
  assertNear(product.bounds.size.y, 2.13, "length");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["grip", "tip"]);
  assert.ok(typeof product.controls.bend === "number");
});

test("fishing rod changes model and reports faulty sizes", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeFishingRod.part({ model: "NJX602MLFS" }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 0.106, "model mass");
  assertNear(product.bounds.size.y, 1.83, "model length");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeFishingRod.part({ length: -2 }));
  assert.ok(faulty.errors.length > 0, "negative length reports a finding");
});

test("fishing rod wires bend to hinge joint and forwards supplied handle grip", () => {
  const rod = AutoMovieArchetypeFishingRod.part({ bend: 25 });
  assert.ok(rod.controls && "joint" in rod.controls.bend!);
  assert.equal(rod.joins.bend?.type, "hinge");
  const custom = AutoMovieArchetypeFishingRod.part({
    handle: {
      type: "leaf",
      element: { shape: { type: "box", width: 0.02, height: 0.15, depth: 0.02 }, material: "cork", weight: { type: "measured", kg: 0.03 } },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
      sites: { grip: { frame: { xyz: [0, 0.07, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    },
  });
  assert.equal(custom.sites?.grip?.use, "handle");
});
