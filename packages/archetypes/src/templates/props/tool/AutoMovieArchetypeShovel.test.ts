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
