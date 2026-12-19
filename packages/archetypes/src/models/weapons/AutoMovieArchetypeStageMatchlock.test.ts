import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStageMatchlock } from "./AutoMovieArchetypeStageMatchlock";

const GUN = AutoMovieArchetypeStageMatchlock.create();

test("holds the match's burning end over the pan's footprint, above its socket", (): void => {
  const end = GUN.affordance("match").frame.translation;
  const across = archetypeExtent(GUN, "x", ["pan"]);
  const along = archetypeExtent(GUN, "z", ["pan"]);
  assert.ok(end.x >= across.low && end.x <= across.high);
  assert.ok(end.z >= along.low && end.z <= along.high);
  assert.ok(end.y > GUN.affordance("pan").frame.translation.y);
  assert.ok(Math.abs(GUN.affordance("pan").frame.translation.z - end.z) <= 1e-15);
});

test("starts the fore-stock under the barrel's rear, the barrel its length to the muzzle", (): void => {
  const barrel = archetypeExtent(GUN, "z", ["barrel"]);
  assert.ok(Math.abs(archetypeExtent(GUN, "z", ["fore-stock"]).low - barrel.low) <= 1e-12);
  assert.ok(Math.abs(barrel.size - GUN.dimensions.barrel!) <= 1e-12);
  assert.ok(archetypeExtent(GUN, "y", ["fore-stock"]).high < archetypeExtent(GUN, "y", ["barrel"]).high);
});
