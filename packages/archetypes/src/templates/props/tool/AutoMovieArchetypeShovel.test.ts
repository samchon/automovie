import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeShovel } from "./AutoMovieArchetypeShovel";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("shovel stands on its blade edge at reference mass and height", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeShovel.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 2.3, "mass");
  assertNear(product.bounds.size.x, 0.22, "width");
  assertNear(product.bounds.size.y, 1.12, "height");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["face", "grip", "step", "supportGrip"]);
});

test("shovel follows a longer shaft and reports faulty spans", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeShovel.part({ length: 1.3, dish: 0.03 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assertNear(product.bounds.size.y, 1.3, "extended height");
  const grip = product.sites!.find(({ id }) => id === "grip")!;
  assert.ok(grip.frame.translation.y > 1.2, "grip follows length");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeShovel.part({ width: -0.2 }));
  assert.ok(faulty.errors.length > 0, "negative width reports a finding");
});

test("shovel builds dished blade loft, D-grip arms and forwards supplied handle sites", () => {
  const shovel = AutoMovieArchetypeShovel.part();
  const blade = shovel.uses.blade?.part;
  assert.ok(blade?.type === "leaf" && blade.element.shape.type === "loft");
  assert.ok("leftArm" in shovel.uses && "rightArm" in shovel.uses);
  const custom = AutoMovieArchetypeShovel.part({
    handle: {
      type: "leaf",
      element: { shape: { type: "box", width: 0.03, height: 0.7, depth: 0.03 }, material: "wood", weight: { type: "measured", kg: 0.5 } },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
      sites: {
        grip: { frame: { xyz: [0, 0.65, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
        supportGrip: { frame: { xyz: [0, 0.3, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
      },
    },
  });
  assert.equal(custom.sites?.grip?.use, "shaft");
  assert.equal(custom.sites?.supportGrip?.use, "shaft");
});
