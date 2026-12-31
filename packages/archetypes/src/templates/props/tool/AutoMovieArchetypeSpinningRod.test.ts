import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSpinningRod } from "./AutoMovieArchetypeSpinningRod";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("spinning rod stands with grip, tip, crank grip and controls", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeSpinningRod.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null && product.controls !== null);
  assertNear(product.weight.mass, 0.4, "mass");
  assertNear(product.bounds.size.y, 2.1, "length");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["crankGrip", "grip", "tip"]);
  assert.ok(typeof product.controls.crank === "number" && typeof product.controls.rotor === "number");
});

test("spinning rod adds bend control and reports faulty spans", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeSpinningRod.part({ bow: 15, length: 2.4 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.controls !== null && typeof product.controls.bow === "number");
  assert.ok(product.bounds !== null);
  assertNear(product.bounds.size.y, 2.4, "length");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeSpinningRod.part({ gripDiameter: -0.025 }));
  assert.ok(faulty.errors.length > 0, "negative grip diameter reports a finding");
});

test("spinning rod wires crank, rotor and bow to hinges, adds guides and forwards handle grip", () => {
  const rod = AutoMovieArchetypeSpinningRod.part({ bow: 20, guides: 4 });
  assert.ok(rod.controls && "joint" in rod.controls.crank! && "joint" in rod.controls.rotor! && "joint" in rod.controls.bow!);
  assert.equal(Object.keys(rod.uses).filter((name) => /^guide\d+$/.test(name)).length, 4);
  const custom = AutoMovieArchetypeSpinningRod.part({
    handle: {
      type: "leaf",
      element: { shape: { type: "box", width: 0.03, height: 0.2, depth: 0.03 }, material: "cork", weight: { type: "measured", kg: 0.05 } },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
      sites: { grip: { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    },
  });
  assert.equal(custom.sites?.grip?.use, "grip");
});
