import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStagePercussionRifle } from "./AutoMovieArchetypeStagePercussionRifle";

const GUN = AutoMovieArchetypeStagePercussionRifle.create();

test("seats the cap on the nipple's top, a centimetre ahead of the breech", (): void => {
  const socket = GUN.affordance("nipple").frame.translation;
  const { length, barrel } = GUN.dimensions;
  assert.ok(length !== undefined && barrel !== undefined);
  assert.ok(Math.abs(archetypeExtent(GUN, "y", ["nipple"]).high - socket.y) <= 1e-15);
  assert.ok(Math.abs(socket.z - (length - barrel + 0.01)) <= 1e-15);
});

test("starts the fore-stock under the barrel's rear, the barrel its length to the muzzle", (): void => {
  const barrel = archetypeExtent(GUN, "z", ["barrel"]);
  assert.ok(Math.abs(archetypeExtent(GUN, "z", ["fore-stock"]).low - barrel.low) <= 1e-12);
  assert.ok(Math.abs(barrel.size - GUN.dimensions.barrel!) <= 1e-12);
  assert.ok(archetypeExtent(GUN, "y", ["fore-stock"]).high < archetypeExtent(GUN, "y", ["barrel"]).high);
});
