import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createRhythmicBallArchetype } from "./createRhythmicBallArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("createRhythmicBallArchetype", (): void => {
  test("rests on the floor, held round its centre, the palm under it", (): void => {
    const ball = requireArchetypeFixture(createRhythmicBallArchetype({ diameter: 0.19 }, 1));
    assert(Math.abs(archetypeExtent(ball, "y").low) <= 1e-12, "on the floor");
    const grip = ball.affordance("grip");
    assert.deepEqual(grip.frame.translation, { x: 0, y: 0.095, z: 0 });
    assert.equal(grip.aperture, 0.19);
    assert.deepEqual(ball.affordance("palm").frame.translation, { x: 0, y: 0, z: 0 });
  });
});
