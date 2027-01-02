import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeRaceRail } from "./AutoMovieArchetypeRaceRail";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("RaceRail repeats posts along straights and turns and exposes start site", () => {
  const radius = 10;
  const lap = 100;
  const post = 0.06;
  const spacing = 5;
  const straight = lap / 2 - Math.PI * radius;
  const turnPosts = Math.ceil((Math.PI * radius) / spacing);
  const product = readPartProducts(compiler, AutoMovieArchetypeRaceRail.part({ radius, lap, post, spacing, massKg: 12 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(Math.abs(product.bounds.size.x - (2 * radius + 2 * post)) < 1e-6);
  const expectedZ = straight + 2 * radius * AutoMovieGeometryMath.cos(Math.PI / (2 * turnPosts)) + 2 * post;
  assert.ok(Math.abs(product.bounds.size.z - expectedZ) < 1e-6);
  assert.ok(product.weight !== null && product.weight.mass > 12);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["start"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("RaceRail reports laps too short for its two turns", () => {
  const faulty = readPartProducts(compiler, AutoMovieArchetypeRaceRail.part({ radius: 20, lap: 50 }));
  assert.ok(faulty.errors.length > 0);
});
