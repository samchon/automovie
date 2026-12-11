import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { createCord } from "./createCord";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../test/archetypes/assertArchetypeRefused";

function near(actual: number | undefined, expected: number, label: string): void {
  assert.ok(actual !== undefined && Math.abs(actual - expected) < 1e-12, `${label}: ${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, expected: readonly [number, number, number], label: string): void {
  near(actual.x, expected[0], `${label}.x`);
  near(actual.y, expected[1], `${label}.y`);
  near(actual.z, expected[2], `${label}.z`);
}

test("lays each line straight along X on the floor at its bands' middles, held at both ends round its diameter", (): void => {
  for (const [model, length, diameter, linearMass, grip] of [
    ["rope", 9, 0.02, 0.25, "power"],
    ["lace", 1.2, 0.0035, 0.00175, "precision"],
  ] as const) {
    const line = requireArchetypeFixture(createCord({ model }));
    const published = line.record;
    assert.ok(published?.kind === "cord", `${model} publishes its record`);
    near(published.diameter, diameter, `${model} diameter`);
    near(published.linearMass, linearMass, `${model} linear mass`);
    nearVector(published.ends[0], [length / 2, diameter / 2, 0], `${model} first end`);
    nearVector(published.ends[1], [-length / 2, diameter / 2, 0], `${model} second end`);
    for (const [id, end, out] of [
      ["firstEnd", published.ends[0], 1],
      ["secondEnd", published.ends[1], -1],
    ] as const) {
      const handle: IAutoMovieAffordance = line.affordance(id);
      assert.deepEqual([handle.kind, handle.grip], ["handle", grip]);
      nearVector(handle.frame.translation, [end.x, end.y, end.z], `${model} ${id}`);
      nearVector(AutoMovieArchetypeFrame.axis(handle.frame, "x"), [out, 0, 0], `${model} ${id} +X`);
      near(handle.aperture, diameter, `${model} ${id} aperture`);
    }
  }
});

test("refuses a dimension outside its model's band", (): void => {
  assertArchetypeRefused(createCord({ model: "lace", length: 3 }), { axis: "length" });
});
