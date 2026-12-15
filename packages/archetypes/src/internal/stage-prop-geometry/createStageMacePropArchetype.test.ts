import assert from "node:assert/strict";
import type { IAutoMovieAffordance } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageMaceProp } from "../../props/equipment/AutoMovieArchetypeStageMaceProp";
import { test } from "vitest";
import { createStageMacePropArchetype } from "./createStageMacePropArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";

test("puts the motion contacts on the upper and forward extremes of the ornament", (): void => {
  for (const height of [0.7, 1.4]) {
    const model: AutoMovieArchetype<AutoMovieArchetypeStageMaceProp.Affordance, AutoMovieArchetypeStageMaceProp.Dimension> =
      requireArchetypeFixture(createStageMacePropArchetype({ height }));
    const point: IAutoMovieAffordance = model.affordance("point");
    const strike: IAutoMovieAffordance = model.affordance("strike");
    assert.equal(point.direction, "along");
    assert.equal(strike.direction, "normal");
    assert.ok(Math.abs(point.frame.translation.y - height) <= 1e-12);
    assert.ok(Math.abs(strike.frame.translation.z - archetypeExtent(model, "z", ["ornament"]).high) <= 1e-12);
    assert.ok(strike.frame.translation.y > model.affordance("grip").frame.translation.y);
  }
});

test("caps the shaft with a ball 11.5% of the height across in radius, its top at the height", (): void => {
  for (const height of [0.7, 1.4]) {
    const mace = requireArchetypeFixture(createStageMacePropArchetype(height === 0.7 ? {} : { height }));
    const ball = mace.parts.find((candidate): boolean => candidate.id === "ornament");
    if (ball?.geometry.type !== "primitive" || ball.geometry.shape.type !== "sphere" || ball.transform === null) assert.fail("ornament");
    assert.ok(Math.abs(ball.geometry.shape.radius - 0.115 * height) <= 1e-15);
    assert.ok(Math.abs(ball.transform.translation.y + ball.geometry.shape.radius - height) <= 1e-15);
  }
});
