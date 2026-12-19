import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStageHolster } from "./AutoMovieArchetypeStageHolster";

const INCH: number = 0.0254;

test("holds the pistol's socket at the chosen ride above the belt, the pouch hanging its depth below", (): void => {
  for (const [model, ride] of [["midRide", 0], ["lowRide", -1.5 * INCH], ["highRide", 1.5 * INCH]] satisfies ["midRide" | "lowRide" | "highRide", number][]) {
    const holster = requireArchetypeFixture(AutoMovieArchetypeStageHolster.create({ model }, 1));
    const depth: number | undefined = holster.dimensions.depth;
    assert.ok(depth !== undefined);
    const socket = holster.affordance("socket").frame.translation;
    const pouch = archetypeExtent(holster, "y", ["pouch"]);
    const across = archetypeExtent(holster, "x", ["pouch"]);
    assert.ok(Math.abs(socket.y - ride) <= 1e-15, `${model}: socket height`);
    assert.ok(socket.x >= across.low && socket.x <= across.high, `${model}: socket over the pouch`);
    assert.ok(Math.abs(pouch.high - ride) <= 1e-15, `${model}: pouch mouth`);
    assert.ok(Math.abs(pouch.size - depth) <= 1e-12, `${model}: pouch depth`);
    assert.deepEqual(holster.affordance("belt").frame.translation, { x: 0, y: 0, z: 0 });
  }
});
