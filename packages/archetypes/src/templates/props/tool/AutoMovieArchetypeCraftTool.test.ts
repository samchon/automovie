import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCraftTool } from "./AutoMovieArchetypeCraftTool";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("craft tool declares its kind along +Z with grip and tip", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeCraftTool.part({ kind: "paintbrush" }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null && product.weight !== null && product.weight.mass > 0);
  assertNear(product.bounds.size.z, 0.28, "length");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["grip", "tip"]);
});

test("craft tool kind controls sites and reports faulty sizes", () => {
  const needle = readPartProducts(compiler, AutoMovieArchetypeCraftTool.part({ kind: "needle" }));
  assert.deepEqual(needle.errors, []);
  assert.deepEqual([...(needle.sites ?? [])].map(({ id }) => id).sort(), ["eye", "grip", "tip"]);
  const loop = readPartProducts(compiler, AutoMovieArchetypeCraftTool.part({ kind: "loopTool", loop: 0.01 }));
  assert.deepEqual(loop.errors, []);
  const faulty = readPartProducts(compiler, AutoMovieArchetypeCraftTool.part({ length: -0.2 }));
  assert.ok(faulty.errors.length > 0, "negative length reports a finding");
});

test("paintbrush includes ferrule and forwards supplied handle grip", () => {
  const brush = AutoMovieArchetypeCraftTool.part({ kind: "paintbrush" });
  assert.ok("ferrule" in brush.uses);
  const custom = AutoMovieArchetypeCraftTool.part({
    kind: "baton",
    handle: {
      type: "leaf",
      element: { shape: { type: "box", width: 0.01, height: 0.1, depth: 0.01 }, material: "wood", weight: { type: "measured", kg: 0.02 } },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
      sites: { grip: { frame: { xyz: [0, 0.05, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    },
  });
  assert.equal(custom.sites?.grip?.use, "shaft");
  assert.equal(custom.sites?.grip?.name, "grip");
});
