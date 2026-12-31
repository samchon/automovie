import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeBall } from "./AutoMovieArchetypeBall";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("ball rests on the floor by kind with its sites and mass", () => {
  const football = readPartProducts(compiler, AutoMovieArchetypeBall.part());
  assert.deepEqual(football.errors, []);
  assert.ok(football.bounds !== null && Math.abs(football.bounds.min.y) < 1e-5);
  assert.ok(football.bounds.max.y > 0.2);
  assert.deepEqual([...(football.sites ?? []).map(({ id }) => id)].sort(), ["grip", "top"]);
  const puck = readPartProducts(compiler, AutoMovieArchetypeBall.part({ kind: "puck" }));
  assert.deepEqual(puck.errors, []);
  assert.deepEqual([...(puck.sites ?? []).map(({ id }) => id)].sort(), ["edge", "grip", "top"]);
  const specimen = readPartProducts(compiler, AutoMovieArchetypeBall.part({ diameter: 0.4, massKg: 0.1, material: "plastic" }));
  assert.ok(specimen.weight !== null && Math.abs(specimen.weight.mass - 0.1) < 1e-9);
});
