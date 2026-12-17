import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createSphericalBallArchetype } from "./createSphericalBallArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("createSphericalBallArchetype", (): void => {
  test("rests on the ground and keeps its contacts on the ball", (): void => {
    const ball = requireArchetypeFixture(createSphericalBallArchetype({ kind: "tennis", diameter: 0.067 }, 1));
    assert(Math.abs(archetypeExtent(ball, "y").low) <= 1e-12, "on the ground");
    assert.deepEqual(ball.affordance("top").frame.translation, { x: 0, y: 0.067, z: 0 });
  });
});
