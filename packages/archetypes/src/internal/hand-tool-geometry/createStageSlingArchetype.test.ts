import { AutoMovieCoreVector3 } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createStageSlingArchetype } from "./createStageSlingArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

test("hangs each taut cord from a pouch end to the hand and seats the stone on the pouch", (): void => {
  const sling = requireArchetypeFixture(createStageSlingArchetype({}, 1));
  const { length, pouchLength } = sling.dimensions;
  assert.ok(length !== undefined && pouchLength !== undefined);
  const hand: number = sling.affordance("grip").frame.translation.y;
  assert.ok(
    Math.abs(AutoMovieCoreVector3.distance({ x: 0, y: 0, z: pouchLength / 2 }, { x: 0, y: hand, z: 0 }) - (length - pouchLength) / 2) <= 1e-12,
    "each cord spans its share",
  );
  assert.ok(Math.abs(sling.affordance("release").frame.translation.y - hand) <= 1e-12, "the knot at the hand too");
  assert.ok(sling.affordance("grip").frame.translation.x > 0 && sling.affordance("release").frame.translation.x < 0, "on opposite sides of the hand");
  assert.ok(Math.abs(sling.affordance("pouch").frame.translation.y - archetypeExtent(sling, "y", ["pouch"]).high) <= 1e-12);
});
