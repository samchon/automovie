import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeScrewdriver } from "./AutoMovieArchetypeScrewdriver";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("screwdriver stands on its butt with grip and axial face", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeScrewdriver.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 4 * 0.45359237 / 16, "mass");
  assertNear(product.bounds.size.y, 0.108 + 4 * 0.0254, "length");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["face", "grip"]);
});

test("screwdriver follows a longer shank and reports faulty sizes", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeScrewdriver.part({ blade: 0.12, tip: "slot" }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assertNear(product.bounds.size.y, 0.108 + 0.12, "extended length");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeScrewdriver.part({ gripDiameter: -0.035 }));
  assert.ok(faulty.errors.length > 0, "negative grip diameter reports a finding");
});

test("screwdriver forwards grip from a supplied handle slot", () => {
  const custom = AutoMovieArchetypeScrewdriver.part({
    handle: {
      type: "leaf",
      element: { shape: { type: "box", width: 0.03, height: 0.1, depth: 0.03 }, material: "wood", weight: { type: "measured", kg: 0.05 } },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
      sites: { grip: { frame: { xyz: [0, 0.05, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    },
  });
  assert.equal(custom.sites?.grip?.use, "handle");
});
