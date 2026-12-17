import assert from "node:assert/strict";
import { test } from "vitest";

import { createJerseyBarrierArchetype } from "./createJerseyBarrierArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

const ROUNDING: number = 1e-12;

test("stands on the top face along the barrier and weighs its mass per metre over its length", (): void => {
  const barrier = requireArchetypeFixture(createJerseyBarrierArchetype({}, 4));
  const { height, width, length, top, massPerMetre } = barrier.dimensions;
  assert.ok(height !== undefined && width !== undefined && length !== undefined && top !== undefined && massPerMetre !== undefined);
  const surface = barrier.affordances.find(({ id }) => id === "top");
  assert.ok(surface !== undefined);
  assert.ok(Math.abs(surface.frame.translation.y - height) <= ROUNDING && Math.abs(surface.frame.translation.z - width / 2) <= ROUNDING);
  assert.equal(surface.width, length);
  assert.equal(surface.depth, top);
  assert.ok(Math.abs((barrier.body?.mass ?? NaN) - massPerMetre * length) <= ROUNDING * massPerMetre * length);
});
