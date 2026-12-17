import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createWaterPoloBallArchetype } from "./createWaterPoloBallArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("createWaterPoloBallArchetype", (): void => {
  test("floats centred on the origin, held round its centre, its top a radius up", (): void => {
    const ball = requireArchetypeFixture(createWaterPoloBallArchetype({ circumference: 0.7 }, 1));
    const radius: number = 0.7 / (2 * Math.PI);
    assert(Math.abs(archetypeExtent(ball, "y").low + radius) <= 1e-12, "centred");
    const grip = ball.affordance("grip");
    assert.deepEqual(grip.frame.translation, { x: 0, y: 0, z: 0 });
    assert.equal(grip.aperture, 2 * radius);
    assert.deepEqual(ball.affordance("top").frame.translation, { x: 0, y: radius, z: 0 });
  });
});
