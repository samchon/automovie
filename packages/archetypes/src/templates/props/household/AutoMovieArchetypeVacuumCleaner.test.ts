import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeVacuumCleaner } from "./AutoMovieArchetypeVacuumCleaner";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("vacuum cleaner stands on its head and wheels at its reference size and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeVacuumCleaner.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 5, "mass");
  assertNear(product.bounds.size.x, 0.366, "width");
  assertNear(product.bounds.size.y, 1.1125, "height");
  assertNear(product.bounds.size.z, 0.3425, "depth");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["floorHead", "grip", "powerTriggerPush"]);
});

test("vacuum cleaner carries its trigger along the wand and reports faulty sizes", () => {
  const part = AutoMovieArchetypeVacuumCleaner.part();
  const rest = readPartProducts(compiler, part);
  const pulled = readPartProducts(compiler, part, { powerTrigger: 0.008 });
  const at = (product: typeof rest): readonly [number, number, number] => {
    const site = product.sites!.find(({ id }) => id === "powerTriggerPush")!;
    const p = site.frame.translation;
    return [p.x, p.y, p.z];
  };
  const a = at(rest);
  const b = at(pulled);
  assertNear(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), 0.008, "trigger travel");
  assert.ok(rest.controls !== null);
  assert.deepEqual(Object.keys(rest.controls).sort(), ["neckHinge", "powerTrigger", "wheelSpin"]);
  const faulty = readPartProducts(compiler, AutoMovieArchetypeVacuumCleaner.part({ headWidth: -0.3 }));
  assert.ok(faulty.errors.length > 0, "negative head width reports a finding");
});
