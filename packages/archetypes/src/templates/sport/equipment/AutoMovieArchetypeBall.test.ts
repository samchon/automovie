import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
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
  assert.deepEqual(specimen.errors, []);
  assert.ok(specimen.weight !== null && Math.abs(specimen.weight.mass - 0.1) < 1e-9);
  for (const [product, height] of [[puck, 0.025], [specimen, 0.4]] as const) {
    assertNear(product.bounds!.min.y, 0, "floor");
    assertNear(product.bounds!.max.y, height, "height");
    assertNear(product.ports!.base!.xyz[1], 0, "base");
    assertNear(product.ports!.top!.xyz[1], height, "top");
    assertNear(product.ports!.grip!.xyz[1], height / 2, "centre");
  }
});

for (const circumference of [0.68, 0.69, 0.70])
  test(`Ball football derives the diameter from ${circumference} m circumference`, () => {
    const part = circumference === 0.69
      ? AutoMovieArchetypeBall.part()
      : AutoMovieArchetypeBall.part({ kind: "football", circumference });
    const ball = readPartProducts(compiler, part);
    assert.deepEqual(ball.errors, []);
    assertNear(ball.dimensions!.circumference!, circumference, "circumference");
    assertNear(ball.dimensions!.diameter!, circumference / Math.PI, "diameter");
    assertNear(ball.bounds!.size.y, circumference / Math.PI, "physical diameter");
    assertNear(ball.weight!.mass, 0.43, "football mass");
  });

test("Ball puck keeps its measured thickness independent of its diameter", () => {
  const puck = readPartProducts(compiler, AutoMovieArchetypeBall.part({ kind: "puck" }));
  assert.deepEqual(puck.errors, []);
  assertNear(puck.bounds!.size.y, 0.025, "thickness");
  assertNear(puck.bounds!.size.x, 0.076, "diameter");
});

test("Ball custom diameter determines the circumference without a football reference", () => {
  const ball = readPartProducts(compiler, AutoMovieArchetypeBall.part({ diameter: 0.4, massKg: 0.1, material: "plastic" }));
  assert.deepEqual(ball.errors, []);
  assertNear(ball.dimensions!.circumference!, 0.4 * Math.PI, "specimen circumference");
  assertNear(ball.weight!.mass, 0.1, "specimen mass");
});
