import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBroom } from "./AutoMovieArchetypeBroom";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("broom stands on its bristles at reference size and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeBroom.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 0.7, "mass");
  assertNear(product.bounds.size.x, 0.3, "width");
  assertNear(product.bounds.size.y, 1.56, "height");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["face", "grip", "lowerGrip", "upperGrip"]);
  assert.ok(product.controls === null || Object.keys(product.controls).length === 0);
});

test("broom adds a lean control and reports invalid sizes", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeBroom.part({ lean: 20 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.controls !== null && typeof product.controls.lean === "number");
  const moved = readPartProducts(compiler, AutoMovieArchetypeBroom.part({ lean: 20 }), { lean: 20 });
  const face = moved.sites!.find(({ id }) => id === "face")!;
  assert.ok(Math.abs(face.frame.translation.y) > 1e-6, "bristle face moves with lean");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeBroom.part({ width: -0.3 }));
  assert.ok(faulty.errors.length > 0, "negative width reports a finding");
});
