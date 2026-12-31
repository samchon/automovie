import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeForestAxe } from "./AutoMovieArchetypeForestAxe";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("forest axe stands on its head with edge and grip", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeForestAxe.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 1.2, "mass");
  assertNear(product.bounds.size.y, 0.635, "length");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["edge", "grip"]);
});

test("forest axe follows a longer handle and reports faulty spans", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeForestAxe.part({ length: 0.75, pollInset: 0.03 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assertNear(product.bounds.size.y, 0.75, "length");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeForestAxe.part({ edge: -0.09 }));
  assert.ok(faulty.errors.length > 0, "negative edge reports a finding");
});

test("forest axe uses tapered blade head loft and forwards supplied handle grip", () => {
  const axe = AutoMovieArchetypeForestAxe.part();
  const head = axe.uses.head?.part;
  assert.ok(head?.type === "leaf" && head.element.shape.type === "loft");
  const custom = AutoMovieArchetypeForestAxe.part({
    handle: {
      type: "leaf",
      element: { shape: { type: "box", width: 0.03, height: 0.55, depth: 0.03 }, material: "wood", weight: { type: "measured", kg: 0.3 } },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
      sites: { grip: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    },
  });
  assert.equal(custom.sites?.grip?.use, "handle");
});
