import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeExerciseMat } from "./AutoMovieArchetypeExerciseMat";

test("The alternate catalogue mats lie flat and an authored roll turns in the hand", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeExerciseMat.part({
      kind: "yoga", size: "85in", width: 0.68, rolled: { diameter: 0.16, core: 0.04 },
      massKg: 4.4,
      color: "#125368",
      material: "rubber",
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 4.4, "whole mass");
    assert.ok(Object.values(product.solids!).flat().some((solid) => solid.material === "rubber"));
    const painted = Object.entries(product.looks!).filter(([id]) => id.includes("mat/mat"));
    assert.ok(painted.length > 0);
    for (const [id, look] of painted) assert.equal(look.color, "#125368", id);
    const roll = product.sites!.find(({ id }) => id === "roll");
    assert.ok(roll?.surface?.type === "line");
    assert.equal(roll.surface.points.length, 2);
    assertNear(roll.surface.points[1]!.x - roll.surface.points[0]!.x, 0.68, "roll length");
    assertNear(roll.surface.radius, 0.08, "roll radius");
    assert.deepEqual(roll.holds, { turnX: { type: "open" } });
    for (const [input, length, width, thickness] of [
      [{ kind: "yoga", size: "85in" }, 2.159, 0.66, 0.006],
      [{ kind: "gym", size: "73.2in" }, 1.85928, 0.61722, 0.0127],
    ] as const) {
      const flat = readPartProducts(compiler, AutoMovieArchetypeExerciseMat.part(input));
      assert.deepEqual(flat.errors, []);
      const { x, y, z } = flat.bounds!.size;
      assertTriple([x, y, z], [width, thickness, length], input.size);
    }
  } finally {
    compiler.close();
  }
});
