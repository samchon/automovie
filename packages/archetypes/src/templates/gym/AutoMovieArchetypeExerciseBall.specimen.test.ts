import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeExerciseBall } from "./AutoMovieArchetypeExerciseBall";

test("An inflated exercise ball carries a rolling resistance and two support patches", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeExerciseBall.part({
      fill: "air", diameter: 0.6, wall: 0.03, rolling: 0.007,
      massKg: 1.3,
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 1.3, "whole mass");
    const top = product.sites!.find(({ id }) => id === "top")?.surface;
    assert.ok(top?.type === "patch");
    assert.equal(top.outline.length, 4);
    for (const { x, z } of top.outline) {
      assertNear(Math.abs(x), 0.15, "top half width");
      assertNear(Math.abs(z), 0.15, "top half depth");
    }
    const seat = product.sites!.find(({ id }) => id === "seat")?.surface;
    assert.ok(seat?.type === "patch");
    assert.equal(seat.outline.length, 4);
    const depths = seat.outline.map(({ z }) => z);
    assertNear(Math.max(...depths) - Math.min(...depths), 0.3, "seat depth");
    for (const { x } of seat.outline) assertNear(Math.abs(x), 0.15, "seat half width");
    assert.equal(product.rig!.materials!.find(({ id }) => id === "plastic")?.rolling, 0.007);
    const pairs = product.symmetries!.flatMap(({ parts }) => parts);
    assert.ok(pairs.some(({ from, to }) => from === "leftGrip" && to === "rightGrip"));
    assert.ok(pairs.some(({ from, to }) => from === "rightGrip" && to === "leftGrip"));
    const fixture = openPartFixture({
      thick: part,
      thin: AutoMovieArchetypeExerciseBall.part({ fill: "air", diameter: 0.6, massKg: 1.3, wall: 0.003 }),
    });
    try {
      const moment = (id: string) => Object.values(requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id }, { type: "moments" },
        ),
      ))[0]!.inertia.x;
      assert.ok(moment("thin") > moment("thick"), "a thinner wall carries more mass at the rim");
    } finally {
      fixture.close();
    }
  } finally {
    compiler.close();
  }
});
