import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeRaceRail } from "./AutoMovieArchetypeRaceRail";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("RaceRail repeats posts along straights and turns and exposes start site", () => {
  const radius = 10;
  const lap = 100;
  const straight = lap / 2 - Math.PI * radius;
  const product = readPartProducts(compiler, AutoMovieArchetypeRaceRail.part({ radius, lap, post: 0.06, spacing: 5, massKg: 12 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.bounds.size.x >= 2 * radius);
  assert.ok(product.bounds.size.z >= straight + 2 * radius);
  assert.ok(product.weight !== null && product.weight.mass > 12);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["start"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("RaceRail reports laps too short for its two turns", () => {
  const faulty = readPartProducts(compiler, AutoMovieArchetypeRaceRail.part({ radius: 20, lap: 50 }));
  assert.ok(faulty.errors.length > 0);
});
