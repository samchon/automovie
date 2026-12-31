import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeFoldingKnife } from "./AutoMovieArchetypeFoldingKnife";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("folding knife declares a guarded blade hinge and its contacts", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeFoldingKnife.part({ kg: 0.08 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.controls !== null);
  assert.equal(product.weight.mass, 0.08);
  assert.ok(typeof product.controls.blade === "number");
  assert.ok(["grip", "stud", "studPush", "tip"].every((id) => (product.sites ?? []).some((site) => site.id === id)));
});

test("folding knife opens its blade to the half turn and reports faulty spans", () => {
  const part = AutoMovieArchetypeFoldingKnife.part({ blade: 0.08 });
  const opened = readPartProducts(compiler, part, { blade: 180 });
  assert.deepEqual(opened.errors, []);
  assert.ok(opened.sites !== null);
  const faulty = readPartProducts(compiler, AutoMovieArchetypeFoldingKnife.part({ handle: -0.1 }));
  assert.ok(faulty.errors.length > 0, "negative handle reports a finding");
});

test("folding knife shapes blade from IShape and forwards scales grip", () => {
  const knife = AutoMovieArchetypeFoldingKnife.part({ shape: { shoulder: 0.7 } });
  const blade = knife.uses.blade?.part;
  assert.ok(blade?.type === "leaf" && blade.element.shape.type === "loft");
  const custom = AutoMovieArchetypeFoldingKnife.part({
    scales: {
      type: "leaf",
      element: { shape: { type: "box", width: 0.012, height: 0.02, depth: 0.1 }, material: "wood", weight: { type: "measured", kg: 0.04 } },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
      sites: { grip: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    },
  });
  assert.equal(custom.sites?.grip?.use, "handle");
});
