import { AutoMovieCoreTransform } from "@automovie/core";
import type { IAutoMovieAffordance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createCord } from "./createCord";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

function near(actual: number | undefined, expected: number, label: string): void {
  assert.ok(actual !== undefined && Math.abs(actual - expected) < 1e-9, `${label}: ${actual} is not ${expected}`);
}

test("lays each line straight along X on the floor, held at both ends", (): void => {
  for (const { model, grip } of [
    { model: "rope", grip: "power" },
    { model: "lace", grip: "precision" },
  ] as const) {
    const line = requireArchetypeFixture(createCord({ model }));
    const along = archetypeExtent(line, "x");
    near(archetypeExtent(line, "y").low, 0, `${model} on the floor`);
    for (const { id, end, out } of [
      { id: "firstEnd", end: along.high, out: 1 },
      { id: "secondEnd", end: along.low, out: -1 },
    ] as const) {
      const handle: IAutoMovieAffordance = line.affordance(id);
      assert.equal(handle.grip, grip);
      near(handle.frame.translation.x, end, `${model} ${id}`);
      near(AutoMovieCoreTransform.axis(handle.frame, "x").x, out, `${model} ${id} +X`);
    }
  }
});
