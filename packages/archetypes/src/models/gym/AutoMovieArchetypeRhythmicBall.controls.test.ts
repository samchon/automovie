import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeRhythmicBall } from "./AutoMovieArchetypeRhythmicBall";

test("moves mass inward with a thicker shell and allows only the palm roll", () => {
  const part = AutoMovieArchetypeRhythmicBall.part({
    color: "#124563",
    diameter: 0.2, massKg: 0.43, wall: 0.008, rolling: 0.006,
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertPieceColors(product, {
      "ball/ball": "#124563",
    });
    assertNear(product.weight!.mass, 0.43, "total mass");
    assert.deepEqual(product.rig?.materials, [{ id: "rubber", rolling: 0.006 }]);
    assert.deepEqual(product.sites!.find(({ id }) => id === "grip")?.holds, { turnX: { type: "open" } });
    const thin = readPartProducts(compiler, AutoMovieArchetypeRhythmicBall.part({
      diameter: 0.2, massKg: 0.43, wall: 0.002, rolling: 0.006,
    }));
    assert.deepEqual(thin.errors, []);
    assert.deepEqual(thin.bounds, product.bounds);
    assertNear(thin.weight!.mass, 0.43, "thin shell");
    for (const axis of ["xx", "yy", "zz"] as const)
      assert.ok(product.weight!.inertia[axis] < thin.weight!.inertia[axis]);
  } finally {
    compiler.close();
  }
});
