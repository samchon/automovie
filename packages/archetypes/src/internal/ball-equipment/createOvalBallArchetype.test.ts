import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createOvalBallArchetype } from "./createOvalBallArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("createOvalBallArchetype", (): void => {
  test("lies on the ground along X, centred, held round its middle", (): void => {
    const ball = requireArchetypeFixture(createOvalBallArchetype({ kind: "rugby", length: 0.29, diameter: 0.19 }, 1));
    assert(Math.abs(archetypeExtent(ball, "y").low) <= 1e-12, "on the ground");
    assert(Math.abs(archetypeExtent(ball, "x").low + archetypeExtent(ball, "x").high) <= 1e-12, "centred");
    assert.deepEqual(ball.affordance("grip").frame.translation, { x: 0, y: 0.095, z: 0 });
    assert.deepEqual(ball.affordance("top").frame.translation, { x: 0, y: 0.19, z: 0 });
  });
});
