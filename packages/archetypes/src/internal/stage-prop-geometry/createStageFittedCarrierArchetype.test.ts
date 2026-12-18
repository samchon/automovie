import assert from "node:assert/strict";
import { test } from "vitest";
import { createStageFittedCarrierArchetype } from "./createStageFittedCarrierArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

test("leaves the opening clear between the walls' inner faces", (): void => {
  const carrier = requireArchetypeFixture(createStageFittedCarrierArchetype());
  const opening: number = carrier.dimensions.opening ?? Number.NaN;
  for (const [id, axis] of [["left-wall", "x"], ["right-wall", "x"], ["front-wall", "z"], ["rear-wall", "z"]] satisfies [string, "x" | "z"][]) {
    const wall = carrier.parts.find((part): boolean => part.id === id);
    if (wall?.geometry.type !== "primitive" || wall.geometry.shape.type !== "box" || wall.transform === null) assert.fail(id);
    const thickness: number = axis === "x" ? wall.geometry.shape.width : wall.geometry.shape.depth;
    assert.ok(Math.abs(Math.abs(wall.transform.translation[axis]) - thickness / 2 - opening / 2) <= 1e-15, id);
  }
});
