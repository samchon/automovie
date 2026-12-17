import assert from "node:assert/strict";
import { test } from "vitest";
import { createDumbbellArchetype } from "./createDumbbellArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

test("never makes a head thinner than the handle", (): void => {
  // A 1 kg dumbbell leaves each head under 0.15 kg, whose cylinder would be narrower than the handle.
  const model = requireArchetypeFixture(createDumbbellArchetype({ handle: 0.14, diameter: 0.034, mass: 1 }, 1));
  const head = model.parts.find(({ id }) => id === "head-left");
  assert.ok(head?.geometry.type === "primitive" && head.geometry.shape.type === "cylinder");
  assert.equal(head.geometry.shape.radius, 0.017);
});
